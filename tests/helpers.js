import { vi } from 'vitest'

/** Builds a fetch Response with a JSON body (or no body when `body` is undefined). */
export function jsonResponse(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Replaces the global fetch with a mock that answers with the given responses
 * (one per call, in order; the last one is repeated). Returns the mock so the
 * test can inspect how it was called: fetchMock.mock.calls[0] -> [url, init].
 */
export function mockFetch(...responses) {
  let i = 0
  const fetchMock = vi.fn(async () => {
    const next = responses[Math.min(i++, responses.length - 1)]
    // Anything that is not a Response is thrown. Not `instanceof Error`: in jsdom a
    // DOMException (the AbortError of a cancelled request) is not an Error.
    if (!(next instanceof Response)) throw next
    return next.clone() // a Response body can only be read once
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/**
 * Like mockFetch, but the answer depends on the URL: `answer(url)` returns the
 * Response for that call. Use it when the order of the calls is not fixed (for
 * example, a page that loads two different resources).
 */
export function mockFetchByUrl(answer) {
  const fetchMock = vi.fn(async (url) => answer(url).clone())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** [url, init] of the n-th call of a fetch mock. */
export const callOf = (fetchMock, n = 0) => fetchMock.mock.calls[n]