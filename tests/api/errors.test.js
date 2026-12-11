import { describe, expect, it } from 'vitest'
import { ApiError, NETWORK_ERROR_MESSAGE, fieldErrorMessages, isApiError } from '@/api/core/errors.js'
import { jsonResponse } from '../helpers.js'

describe('ApiError.fromResponse', () => {
  it('uses the error, message and details of the API body', async () => {
    const response = jsonResponse(422, {
      error: 'unprocessable_entity',
      message: 'Validation failed',
      details: { title: ["can't be blank"] },
    })
    const error = await ApiError.fromResponse(response)

    expect(isApiError(error)).toBe(true)
    expect(error.status).toBe(422)
    expect(error.code).toBe('unprocessable_entity')
    expect(error.message).toBe('Validation failed')
    expect(error.details).toEqual({ title: ["can't be blank"] })
  })

  it('exposes existing_submission_id of a 409', async () => {
    const response = jsonResponse(409, {
      error: 'conflict',
      message: 'This URL has already been submitted',
      details: { existing_submission_id: 3 },
    })
    const error = await ApiError.fromResponse(response)
    expect(error.existingSubmissionId).toBe(3)
  })

  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not_found'],
  ])('keeps the code of a %i', async (status, code) => {
    const error = await ApiError.fromResponse(jsonResponse(status, { error: code, message: 'msg' }))
    expect(error.status).toBe(status)
    expect(error.code).toBe(code)
  })

  it('gives a readable message when the body is not JSON (proxy HTML page)', async () => {
    const response = new Response('<html>Bad gateway</html>', { status: 502 })
    const error = await ApiError.fromResponse(response)

    expect(error.status).toBe(502)
    expect(error.code).toBe('internal_server_error')
    expect(error.message).toContain('servidor')
    expect(error.details).toBeNull()
  })

  it('falls back to the status when the JSON has no api format', async () => {
    const error = await ApiError.fromResponse(jsonResponse(404, { foo: 'bar' }))
    expect(error.code).toBe('not_found')
    expect(error.details).toBeNull()
  })
})

describe('ApiError.network', () => {
  it('has status 0, the network_error code and a friendly message', () => {
    const error = ApiError.network()
    expect(error.status).toBe(0)
    expect(error.code).toBe('network_error')
    expect(error.isNetworkError).toBe(true)
    expect(error.message).toBe(NETWORK_ERROR_MESSAGE)
  })
})

describe('fieldErrorMessages', () => {
  it('flattens the per-field errors', () => {
    const error = new ApiError({ status: 422, details: { title: ["can't be blank"], url: ['is invalid'] } })
    expect(fieldErrorMessages(error)).toEqual(["title can't be blank", 'url is invalid'])
  })

  it('returns an empty list when there are no details', () => {
    expect(fieldErrorMessages(new ApiError({ status: 404 }))).toEqual([])
    expect(fieldErrorMessages(null)).toEqual([])
  })
})