// The only HTTP client of the application (FE-02).
//
// Components never call fetch(): they use the per-resource modules
// (submissions, comments, users, votes, favorites, hidden), which are built on
// top of request(). Here is where the following is done in one single place:
//   - base URL, taken from VITE_API_URL (see .env.example)
//   - X-API-KEY header with the api-key of the active user
//   - JSON encoding / decoding (and multipart for the image upload)
//   - turning every failure into an ApiError (see errors.js)

import { getActiveApiKey } from './activeUser.js'
import { ApiError } from './errors.js'

// VITE_API_URL already includes the version prefix, e.g. http://localhost:3000/api/v1
const DEFAULT_API_URL = 'http://localhost:3000/api/v1'

export function getBaseUrl() {
  return (import.meta.env?.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '')
}

function buildUrl(path, query) {
  const url = `${getBaseUrl()}${path}`
  const params = new URLSearchParams()
  Object.entries(query ?? {}).forEach(([name, value]) => {
    if (value !== undefined && value !== null) params.append(name, value)
  })
  const queryString = params.toString()
  return queryString ? `${url}?${queryString}` : url
}

/** Encodes a value to be used as one segment of the path. */
export function segment(value) {
  return encodeURIComponent(String(value))
}

/**
 * Sends a request to the API.
 *
 * @param {string} method  GET, POST, PUT or DELETE
 * @param {string} path    path after the base URL, starting with "/"
 * @param {object} [options]
 * @param {object} [options.query]  query string parameters (undefined/null are skipped)
 * @param {object} [options.body]   JSON body
 * @param {FormData} [options.formData]  multipart body (used instead of body)
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<any>} parsed JSON, or null for 204 No Content
 * @throws {ApiError} on any HTTP error or when the server cannot be reached
 */
export async function request(method, path, { query, body, formData, signal } = {}) {
  const headers = { Accept: 'application/json' }
  const apiKey = getActiveApiKey()
  if (apiKey) headers['X-API-KEY'] = apiKey

  const init = { method, headers, signal }
  if (formData) {
    // Do not set Content-Type: the browser adds it with the multipart boundary.
    init.body = formData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(buildUrl(path, query), init)
  } catch (error) {
    if (error?.name === 'AbortError') throw error // the caller cancelled it on purpose
    throw ApiError.network()
  }

  if (!response.ok) throw await ApiError.fromResponse(response)
  if (response.status === 204) return null

  try {
    return await response.json()
  } catch {
    // 2xx with a body that is not JSON: most probably not our back-end answering.
    throw new ApiError({ status: response.status, code: 'unknown_error', message: 'El servidor ha enviat una resposta inesperada.' })
  }
}

export const get = (path, options) => request('GET', path, options)
export const post = (path, options) => request('POST', path, options)
export const put = (path, options) => request('PUT', path, options)
export const del = (path, options) => request('DELETE', path, options)