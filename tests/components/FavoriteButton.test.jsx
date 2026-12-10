import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import FavoriteButton from '@/components/FavoriteButton.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

beforeEach(() => {
  setActiveApiKey('test-key')
})

describe('FavoriteButton (FE-17)', () => {
  it('shows "afegeix a preferits" for an element that is not a favorite', () => {
    render(<FavoriteButton kind="submission" id={7} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'afegeix a preferits' })).toBeTruthy()
  })

  it('shows "treu de preferits" for an element that is a favorite', () => {
    render(<FavoriteButton kind="submission" id={7} favorited onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'treu de preferits' })).toBeTruthy()
  })

  it('marks a submission as favorite with POST and tells the parent it is favorite', async () => {
    const fetchMock = mockFetch(jsonResponse(201, { favorited: true }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="submission" id={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'afegeix a preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/submissions\/7\/favorites$/)
    expect(init.method).toBe('POST')
    expect(init.headers['X-API-KEY']).toBe('test-key')
  })

  it('removes a submission from favorites with DELETE and tells the parent it is not favorite', async () => {
    const fetchMock = mockFetch(jsonResponse(204))
    const onChange = vi.fn()
    render(<FavoriteButton kind="submission" id={7} favorited onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(false))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/submissions\/7\/favorites$/)
    expect(init.method).toBe('DELETE')
    expect(init.headers['X-API-KEY']).toBe('test-key')
  })

  it('marks a comment as favorite with POST on /comments/{id}/favorites', async () => {
    const fetchMock = mockFetch(jsonResponse(201, { favorited: true }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="comment" id={21} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'afegeix a preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/comments\/21\/favorites$/)
    expect(init.method).toBe('POST')
  })

  it('removes a comment from favorites with DELETE on /comments/{id}/favorites', async () => {
    const fetchMock = mockFetch(jsonResponse(204))
    const onChange = vi.fn()
    render(<FavoriteButton kind="comment" id={21} favorited onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(false))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/comments\/21\/favorites$/)
    expect(init.method).toBe('DELETE')
  })

  it('treats a 409 when marking (already a favorite) as success', async () => {
    mockFetch(jsonResponse(409, { error: 'conflict', message: 'Already favorited' }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="submission" id={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'afegeix a preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('treats a 404 when removing (was not a favorite) as success', async () => {
    mockFetch(jsonResponse(404, { error: 'not_found', message: 'Not favorited' }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="submission" id={7} favorited onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(false))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the error on 401 and does not tell the parent anything', async () => {
    mockFetch(jsonResponse(401, { error: 'unauthorized', message: 'Invalid api-key' }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="submission" id={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'afegeix a preferits' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Invalid api-key')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the error on 500 and does not tell the parent anything', async () => {
    mockFetch(jsonResponse(500, { error: 'internal_server_error', message: 'Boom' }))
    const onChange = vi.fn()
    render(<FavoriteButton kind="comment" id={21} favorited onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Boom')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('is disabled while the request is in progress', async () => {
    // A request that never answers keeps the button busy.
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<FavoriteButton kind="submission" id={7} onChange={() => {}} />)
    const button = screen.getByRole('button', { name: 'afegeix a preferits' })

    fireEvent.click(button)

    await waitFor(() => expect(button.disabled).toBe(true))
  })
})
