import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import HideButton from '@/components/HideButton.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

beforeEach(() => {
  setActiveApiKey('test-key')
})

describe('HideButton (FE-18)', () => {
  it('shows "amaga" for a submission that is not hidden', () => {
    render(<HideButton submissionId={7} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'amaga' })).toBeTruthy()
  })

  it('shows "mostra" for a submission that is hidden', () => {
    render(<HideButton submissionId={7} hidden onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'mostra' })).toBeTruthy()
  })

  it('hides the submission with POST and tells the parent it is hidden', async () => {
    const fetchMock = mockFetch(jsonResponse(201, { hidden: true }))
    const onChange = vi.fn()
    render(<HideButton submissionId={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'amaga' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/submissions\/7\/hidden$/)
    expect(init.method).toBe('POST')
    expect(init.headers['X-API-KEY']).toBe('test-key')
  })

  it('shows the submission again with DELETE and tells the parent it is visible', async () => {
    const fetchMock = mockFetch(jsonResponse(204))
    const onChange = vi.fn()
    render(<HideButton submissionId={7} hidden onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'mostra' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(false))
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(/\/submissions\/7\/hidden$/)
    expect(init.method).toBe('DELETE')
    expect(init.headers['X-API-KEY']).toBe('test-key')
  })

  it('treats a 409 when hiding (already hidden) as success', async () => {
    mockFetch(jsonResponse(409, { error: 'conflict', message: 'Submission already hidden' }))
    const onChange = vi.fn()
    render(<HideButton submissionId={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'amaga' }))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the error on 401 and does not tell the parent anything', async () => {
    mockFetch(jsonResponse(401, { error: 'unauthorized', message: 'Invalid api-key' }))
    const onChange = vi.fn()
    render(<HideButton submissionId={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'amaga' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Invalid api-key')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the error inline (a span, valid inside the meta <p>), not as a block box', async () => {
    mockFetch(jsonResponse(401, { error: 'unauthorized', message: 'Invalid api-key' }))
    render(
      <p>
        <HideButton submissionId={7} onChange={() => {}} />
      </p>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'amaga' }))

    const alert = await screen.findByRole('alert')
    expect(alert.tagName).toBe('SPAN')
    expect(alert.className).toBe('hide-button__error')
    expect(alert.closest('p')).not.toBeNull()
  })

  it('shows the error on 500 and does not tell the parent anything', async () => {
    mockFetch(jsonResponse(500, { error: 'internal_server_error', message: 'Boom' }))
    const onChange = vi.fn()
    render(<HideButton submissionId={7} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'amaga' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Boom')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('is disabled while the request is in progress', async () => {
    // A request that never answers keeps the button busy.
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<HideButton submissionId={7} onChange={() => {}} />)
    const button = screen.getByRole('button', { name: 'amaga' })

    fireEvent.click(button)

    await waitFor(() => expect(button.disabled).toBe(true))
  })
})
