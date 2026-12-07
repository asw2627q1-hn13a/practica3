import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api/core/activeUser.js'
import { del, get, getBaseUrl, post, put, request } from '@/api/core/client.js'
import { ApiError, NETWORK_ERROR_MESSAGE } from '@/api/core/errors.js'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

describe('client', () => {
  beforeEach(() => {
    setActiveApiKey(null)
  })

  describe('URL', () => {
    it('is built from the base URL (VITE_API_URL) without trailing slash', () => {
      expect(getBaseUrl().endsWith('/')).toBe(false)
      expect(getBaseUrl()).toContain('/api/v1')
    })

    it('adds the query parameters and skips undefined/null ones', async () => {
      const fetchMock = mockFetch(jsonResponse(200, []))
      await get('/submissions', { query: { list: 'newest', q: undefined, other: null } })

      expect(callOf(fetchMock)[0]).toBe(`${getBaseUrl()}/submissions?list=newest`)
    })

    it('encodes the query values', async () => {
      const fetchMock = mockFetch(jsonResponse(200, []))
      await get('/submissions', { query: { q: 'rails & react' } })

      expect(callOf(fetchMock)[0]).toBe(`${getBaseUrl()}/submissions?q=rails+%26+react`)
    })
  })

  describe('X-API-KEY header', () => {
    it('is sent with the api-key of the active user', async () => {
      setActiveApiKey('key-alice')
      const fetchMock = mockFetch(jsonResponse(200, []))
      await get('/comments')

      expect(callOf(fetchMock)[1].headers['X-API-KEY']).toBe('key-alice')
    })

    it('follows the active user when it changes', async () => {
      const fetchMock = mockFetch(jsonResponse(200, []))

      setActiveApiKey('key-alice')
      await get('/comments')
      setActiveApiKey('key-bob')
      await get('/comments')

      expect(callOf(fetchMock, 0)[1].headers['X-API-KEY']).toBe('key-alice')
      expect(callOf(fetchMock, 1)[1].headers['X-API-KEY']).toBe('key-bob')
    })

    it('is not sent when there is no active user', async () => {
      const fetchMock = mockFetch(jsonResponse(200, []))
      await get('/comments')

      expect(callOf(fetchMock)[1].headers['X-API-KEY']).toBeUndefined()
    })
  })

  describe('request body', () => {
    it('sends JSON with its Content-Type', async () => {
      const fetchMock = mockFetch(jsonResponse(201, { id: 1 }))
      await post('/submissions', { body: { title: 'Hi' } })

      const [, init] = callOf(fetchMock)
      expect(init.method).toBe('POST')
      expect(init.headers['Content-Type']).toBe('application/json')
      expect(init.body).toBe(JSON.stringify({ title: 'Hi' }))
    })

    it('sends FormData without forcing the Content-Type (the browser adds the boundary)', async () => {
      const fetchMock = mockFetch(jsonResponse(200, { id: 1 }))
      const formData = new FormData()
      formData.append('avatar', new Blob(['x'], { type: 'image/png' }), 'a.png')
      await put('/users/1/images', { formData })

      const [, init] = callOf(fetchMock)
      expect(init.body).toBe(formData)
      expect(init.headers['Content-Type']).toBeUndefined()
    })

    it('sends no body on a DELETE', async () => {
      const fetchMock = mockFetch(new Response(null, { status: 204 }))
      await del('/comments/1')

      const [, init] = callOf(fetchMock)
      expect(init.method).toBe('DELETE')
      expect(init.body).toBeUndefined()
    })
  })

  describe('responses', () => {
    it('returns the parsed JSON', async () => {
      mockFetch(jsonResponse(200, [{ id: 1 }]))
      expect(await get('/submissions')).toEqual([{ id: 1 }])
    })

    it('returns null on 204 No Content', async () => {
      mockFetch(new Response(null, { status: 204 }))
      expect(await del('/submissions/1')).toBeNull()
    })

    it('rejects with an ApiError on a 2xx that is not JSON', async () => {
      mockFetch(new Response('<html></html>', { status: 200 }))
      await expect(get('/submissions')).rejects.toBeInstanceOf(ApiError)
    })
  })

  describe('errors', () => {
    it.each([
      [401, 'unauthorized', 'API key is missing or invalid'],
      [403, 'forbidden', 'You can only modify your own submissions'],
      [404, 'not_found', 'Submission with id=999 not found'],
      [409, 'conflict', 'This URL has already been submitted'],
      [422, 'unprocessable_entity', 'Validation failed'],
    ])('a %i reaches the caller as an ApiError with its message', async (status, code, message) => {
      mockFetch(jsonResponse(status, { error: code, message }))

      await expect(request('GET', '/submissions/999')).rejects.toMatchObject({
        name: 'ApiError',
        status,
        code,
        message,
      })
    })

    it('keeps the details of a 422', async () => {
      mockFetch(
        jsonResponse(422, { error: 'unprocessable_entity', message: 'Validation failed', details: { url: ['is invalid'] } }),
      )
      await expect(post('/submissions', { body: {} })).rejects.toMatchObject({ details: { url: ['is invalid'] } })
    })

    it('turns a failed fetch (back-end down) into a readable network error', async () => {
      mockFetch(new TypeError('Failed to fetch'))

      await expect(get('/submissions')).rejects.toMatchObject({
        name: 'ApiError',
        status: 0,
        code: 'network_error',
        message: NETWORK_ERROR_MESSAGE,
      })
    })

    it('does not hide a cancelled request as a network error', async () => {
      const abort = new DOMException('Aborted', 'AbortError')
      mockFetch(abort)

      await expect(get('/submissions')).rejects.toMatchObject({ name: 'AbortError' })
    })
  })
})