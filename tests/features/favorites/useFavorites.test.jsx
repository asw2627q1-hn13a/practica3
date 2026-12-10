import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api'
import { USERS } from '@/config/users.js'
import { useFavorites } from '@/features/favorites/useFavorites.js'
import { callOf, jsonResponse, mockFetch } from '../../helpers.js'

const [FIRST, SECOND] = USERS

beforeEach(() => {
  setActiveApiKey(FIRST.apiKey)
})

describe('useFavorites (FE-17)', () => {
  it('does not call the API when the active api-key is not a known user', () => {
    setActiveApiKey('not-a-hardcoded-key')
    const fetchMock = mockFetch(jsonResponse(200, []))

    const { result } = renderHook(() => useFavorites('submission'))

    expect(result.current.status).toBe('no-user')
    expect(result.current.isFavorite(7)).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reads the favorite submissions of the active user once and knows which ids are favorites', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [{ id: 7 }, { id: 9 }]))

    const { result } = renderHook(() => useFavorites('submission'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.isFavorite(7)).toBe(true)
    expect(result.current.isFavorite('9')).toBe(true) // the id can be a string
    expect(result.current.isFavorite(8)).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(new RegExp(`/users/${FIRST.userId}/favorites/submissions$`))
    expect(init.headers['X-API-KEY']).toBe(FIRST.apiKey)
  })

  it('reads the favorite comments when kind is "comment"', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [{ id: 21 }]))

    const { result } = renderHook(() => useFavorites('comment'))

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.isFavorite(21)).toBe(true)
    expect(callOf(fetchMock, 0)[0]).toMatch(new RegExp(`/users/${FIRST.userId}/favorites/comments$`))
  })

  it('shows loading first and error when the listing cannot be read', async () => {
    mockFetch(jsonResponse(500, { message: 'Boom' }))

    const { result } = renderHook(() => useFavorites('submission'))

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.isFavorite(7)).toBe(false)
  })

  it('setFavorite changes the id locally, without reading the listing again', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [{ id: 7 }]))
    const { result } = renderHook(() => useFavorites('submission'))
    await waitFor(() => expect(result.current.status).toBe('ready'))

    act(() => result.current.setFavorite(7, false))
    expect(result.current.isFavorite(7)).toBe(false)

    act(() => result.current.setFavorite(8, true))
    expect(result.current.isFavorite(8)).toBe(true)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reads the listing again of the new user when the active user changes', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [{ id: 7 }]), jsonResponse(200, [{ id: 9 }]))
    const { result } = renderHook(() => useFavorites('submission'))
    await waitFor(() => expect(result.current.isFavorite(7)).toBe(true))

    act(() => setActiveApiKey(SECOND.apiKey))

    await waitFor(() => expect(result.current.isFavorite(9)).toBe(true))
    expect(result.current.isFavorite(7)).toBe(false)
    expect(callOf(fetchMock, 1)[0]).toMatch(new RegExp(`/users/${SECOND.userId}/favorites/submissions$`))
  })
})
