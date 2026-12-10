import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api'
import { USERS } from '@/config/users.js'
import FavoritesPage from '@/features/favorites/FavoritesPage.jsx'
import { callOf, jsonResponse, mockFetch, mockFetchByUrl } from '../../helpers.js'

const [FIRST] = USERS

const submission = (over = {}) => ({
  id: 1,
  title: 'Sample submission',
  url: 'https://example.com',
  domain: 'example.com',
  text: null,
  submission_type: 'url',
  points: 5,
  comments_count: 2,
  user: { id: 9, username: 'alice' },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
})

const comment = (over = {}) => ({
  id: 21,
  body: 'Great post',
  user: { id: 9, username: 'bob' },
  submission: { id: 7, title: 'Parent submission' },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
})

const renderPage = () =>
  render(
    <MemoryRouter>
      <FavoritesPage />
    </MemoryRouter>,
  )

beforeEach(() => {
  setActiveApiKey(FIRST.apiKey)
})

describe('FavoritesPage (FE-17)', () => {
  it('loads the favorite submissions and comments of the active user and shows both sections', async () => {
    const fetchMock = mockFetchByUrl((url) =>
      url.endsWith('/favorites/submissions')
        ? jsonResponse(200, [submission({ title: 'Saved submission' })])
        : jsonResponse(200, [comment({ body: 'Saved comment' })]),
    )

    renderPage()

    expect(await screen.findByText('Saved submission')).toBeTruthy()
    expect(await screen.findByText('Saved comment')).toBeTruthy()
    const urls = fetchMock.mock.calls.map((call) => call[0])
    expect(urls.some((u) => u.endsWith(`/users/${FIRST.userId}/favorites/submissions`))).toBe(true)
    expect(urls.some((u) => u.endsWith(`/users/${FIRST.userId}/favorites/comments`))).toBe(true)
  })

  it('shows an empty state per section', async () => {
    mockFetch(jsonResponse(200, []))

    renderPage()

    expect(await screen.findByText('No tens cap submission preferida.')).toBeTruthy()
    expect(await screen.findByText('No tens cap comentari preferit.')).toBeTruthy()
  })

  it('shows the error of one section with a retry that loads it again', async () => {
    let failures = 1
    const fetchMock = mockFetchByUrl((url) => {
      if (url.endsWith('/favorites/submissions')) {
        if (failures-- > 0) return jsonResponse(500, { message: 'Boom' })
        return jsonResponse(200, [submission({ title: 'Back again' })])
      }
      return jsonResponse(200, [comment({ body: 'Still here' })])
    })

    renderPage()

    expect((await screen.findByRole('alert')).textContent).toContain('Boom')
    expect(await screen.findByText('Still here')).toBeTruthy() // the other section keeps working
    fireEvent.click(screen.getByRole('button', { name: 'Torna-ho a provar' }))

    expect(await screen.findByText('Back again')).toBeTruthy()
    expect(fetchMock.mock.calls.filter((call) => call[0].endsWith('/favorites/submissions'))).toHaveLength(2)
  })

  it('"treu de preferits" on a submission sends DELETE and the row leaves the section', async () => {
    const fetchMock = mockFetchByUrl((url) =>
      url.endsWith('/favorites/submissions')
        ? jsonResponse(200, [submission({ id: 1, title: 'Remove me' }), submission({ id: 2, title: 'Keep me' })])
        : url.endsWith('/favorites/comments')
          ? jsonResponse(200, [])
          : jsonResponse(204),
    )
    renderPage()
    await screen.findByText('Remove me')

    fireEvent.click(screen.getAllByRole('button', { name: 'treu de preferits' })[0])

    await waitFor(() => expect(screen.queryByText('Remove me')).toBeNull())
    expect(screen.getByText('Keep me')).toBeTruthy()
    const [url, init] = callOf(fetchMock, fetchMock.mock.calls.length - 1)
    expect(url).toMatch(/\/submissions\/1\/favorites$/)
    expect(init.method).toBe('DELETE')
  })

  it('removing the last favorite submission shows its empty text', async () => {
    mockFetchByUrl((url) =>
      url.endsWith('/favorites/submissions')
        ? jsonResponse(200, [submission({ id: 1, title: 'Only one' })])
        : url.endsWith('/favorites/comments')
          ? jsonResponse(200, [])
          : jsonResponse(204),
    )
    renderPage()
    await screen.findByText('Only one')

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    expect(await screen.findByText('No tens cap submission preferida.')).toBeTruthy()
    expect(screen.queryByText('Only one')).toBeNull()
  })

  it('"treu de preferits" on a comment sends DELETE and the comment leaves the section', async () => {
    const fetchMock = mockFetchByUrl((url) =>
      url.endsWith('/favorites/submissions')
        ? jsonResponse(200, [])
        : url.endsWith('/favorites/comments')
          ? jsonResponse(200, [comment({ id: 21, body: 'Remove comment' })])
          : jsonResponse(204),
    )
    renderPage()
    await screen.findByText('Remove comment')

    fireEvent.click(screen.getByRole('button', { name: 'treu de preferits' }))

    await waitFor(() => expect(screen.queryByText('Remove comment')).toBeNull())
    expect(await screen.findByText('No tens cap comentari preferit.')).toBeTruthy()
    const [url, init] = callOf(fetchMock, fetchMock.mock.calls.length - 1)
    expect(url).toMatch(/\/comments\/21\/favorites$/)
    expect(init.method).toBe('DELETE')
  })
})
