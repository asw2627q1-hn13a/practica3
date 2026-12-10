// Single error format for everything that comes out of the service layer.
//
// Every failed call rejects with an ApiError, whatever the cause (API error
// response, back-end down, unexpected answer), so components only need to
// handle one shape:
//
//   error.status   HTTP status (0 when there was no response at all)
//   error.code     stable machine code: bad_request, unauthorized, forbidden,
//                  not_found, conflict, unprocessable_entity,
//                  internal_server_error, network_error or unknown_error
//   error.message  human-readable text, ready to be shown in the UI
//   error.details  per-field errors (422) or extra data (409), or null

export const NETWORK_ERROR_MESSAGE =
  "No es pot connectar amb el servidor. Comprova la connexió o torna-ho a provar d'aquí a una estona."

const UNKNOWN_ERROR_MESSAGE = 'Alguna cosa ha fallat. Torna-ho a provar.'

// Fallback codes for when the answer has no usable JSON body (e.g. an HTML
// error page from a proxy or from Render while the back-end is waking up).
const CODE_BY_STATUS = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'unprocessable_entity',
}

export class ApiError extends Error {
  constructor({ status = 0, code = 'unknown_error', message, details = null } = {}) {
    super(message || UNKNOWN_ERROR_MESSAGE)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  /** True when the back-end did not answer at all. */
  get isNetworkError() {
    return this.code === 'network_error'
  }

  /** 409 on submit/edit with a duplicated url: id of the submission that already has it. */
  get existingSubmissionId() {
    return this.details?.existing_submission_id ?? null
  }

  /** Builds an ApiError from a non-ok fetch Response (body is parsed if possible). */
  static async fromResponse(response) {
    let body = null
    try {
      body = await response.json()
    } catch {
      // Empty or non-JSON body: handled below.
    }
    const status = response.status
    const isApiBody = body && typeof body === 'object' && typeof body.message === 'string'
    return new ApiError({
      status,
      code: (isApiBody && body.error) || CODE_BY_STATUS[status] || (status >= 500 ? 'internal_server_error' : 'unknown_error'),
      message: isApiBody ? body.message : status >= 500 ? 'El servidor ha tingut un problema. Torna-ho a provar més tard.' : UNKNOWN_ERROR_MESSAGE,
      details: (isApiBody && body.details) || null,
    })
  }

  /** The fetch itself failed: back-end down, offline, CORS blocked... */
  static network() {
    return new ApiError({ status: 0, code: 'network_error', message: NETWORK_ERROR_MESSAGE })
  }
}

export function isApiError(error) {
  return error instanceof ApiError
}

/**
 * Flattens the per-field errors of a 422 into a list of messages,
 * e.g. {title: ["can't be blank"]} -> ["title can't be blank"].
 * Returns [] when the error has no field details.
 */
export function fieldErrorMessages(error) {
  const details = error?.details
  if (!details || typeof details !== 'object') return []
  return Object.entries(details).flatMap(([field, messages]) =>
    [].concat(messages).map((message) => `${field} ${message}`),
  )
}