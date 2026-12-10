import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import { USERS } from '@/config/users.js'
import HiddenPage from '@/features/privateLists/HiddenPage.jsx'
import UpvotedPage from '@/features/privateLists/UpvotedPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../../helpers.js'

/** fetch mock that answers according to the URL (the upvoted page makes two calls in no fixed order). */
function mockFetchByUrl(answer) {
  const fetchMock = vi.fn(async (url) => answer(url).clone())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const [FIRST, SECOND] = USERS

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
  points: 2,
  user: { id: 9, username: 'bob' },
  submission_id: 7,
  parent_id: null,
  submission: { id: 7, title: 'Parent submission' },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
})

const renderPage = (page) => render(<MemoryRouter>{page}</MemoryRouter>)

beforeEach(() => {
  localStorage.clear()
  setActiveApiKey(FIRST.apiKey)
})

describe('HiddenPage', () => {
  it('loads /users/{id}/hidden of the active user, with their api-key, and lists the submissions', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [submission({ title: 'Secret one' })]))

    renderPage(<HiddenPage />)

    expect(await screen.findByText('Secret one')).toBeTruthy()
    const [url, init] = callOf(fetchMock, 0)
    expect(url).toMatch(new RegExp(`/users/${FIRST.userId}/hidden$`))
    expect(init.method).toBe('GET')
    expect(init.headers['X-API-KEY']).toBe(FIRST.apiKey)
  })

  it('shows a loading state first', () => {
    mockFetch(jsonResponse(200, []))
    renderPage(<HiddenPage />)
    expect(screen.getByRole('status').textContent).toBe('Carregant…')
  })

  it('shows an empty state when nothing is hidden', async () => {
    mockFetch(jsonResponse(200, []))
    renderPage(<HiddenPage />)
    expect(await screen.findByText('No has amagat cap submission.')).toBeTruthy()
  })

  it('shows the error of the API (403) and retries', async () => {
    const fetchMock = mockFetch(
      jsonResponse(403, { error: 'forbidden', message: 'You can only see your own hidden submissions' }),
      jsonResponse(200, [submission({ title: 'Back again' })]),
    )

    renderPage(<HiddenPage />)

    expect((await screen.findByRole('alert')).textContent).toContain('You can only see your own hidden submissions')
    fireEvent.click(screen.getByRole('button', { name: 'Torna-ho a provar' }))

    expect(await screen.findByText('Back again')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('loads the listing again as the new user when the active user changes', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, [submission({ title: 'Hidden by first' })]),
      jsonResponse(200, [submission({ id: 2, title: 'Hidden by second' })]),
    )

    renderPage(<HiddenPage />)
    await screen.findByText('Hidden by first')

    act(() => setActiveApiKey(SECOND.apiKey))

    expect(await screen.findByText('Hidden by second')).toBeTruthy()
    expect(screen.queryByText('Hidden by first')).toBeNull()
    const [url, init] = callOf(fetchMock, 1)
    expect(url).toMatch(new RegExp(`/users/${SECOND.userId}/hidden$`))
    expect(init.headers['X-API-KEY']).toBe(SECOND.apiKey)
  })

  it('asks to choose a user, without calling the API, when there is no known active user', () => {
    const fetchMock = mockFetch(jsonResponse(200, []))
    setActiveApiKey('not-a-hardcoded-key')

    renderPage(<HiddenPage />)

    expect(screen.getByText('Tria un usuari per veure aquest llistat.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('"mostra" shows the submission again (DELETE) and the row leaves the list', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, [submission({ id: 1, title: 'Hidden one' }), submission({ id: 2, title: 'Hidden two' })]),
      jsonResponse(204),
    )
    renderPage(<HiddenPage />)
    await screen.findByText('Hidden one')

    fireEvent.click(screen.getAllByRole('button', { name: 'mostra' })[0])

    await waitFor(() => expect(screen.queryByText('Hidden one')).toBeNull())
    expect(screen.getByText('Hidden two')).toBeTruthy()
    const [url, init] = callOf(fetchMock, 1)
    expect(url).toMatch(/\/submissions\/1\/hidden$/)
    expect(init.method).toBe('DELETE')
  })

  it('shows "No has amagat cap submission." when the last one is shown again', async () => {
    mockFetch(jsonResponse(200, [submission({ id: 1, title: 'Only one' })]), jsonResponse(204))
    renderPage(<HiddenPage />)
    await screen.findByText('Only one')

    fireEvent.click(screen.getByRole('button', { name: 'mostra' }))

    expect(await screen.findByText('No has amagat cap submission.')).toBeTruthy()
    expect(screen.queryByText('Only one')).toBeNull()
  })
})

describe('UpvotedPage', () => {
  it('loads upvoted submissions and comments and shows both sections', async () => {
    const fetchMock = mockFetchByUrl((url) =>
      url.endsWith('/upvoted/submissions')
        ? jsonResponse(200, [submission({ title: 'Voted submission' })])
        : jsonResponse(200, [comment({ body: 'Voted comment' })]),
    )

    renderPage(<UpvotedPage />)

    expect(await screen.findByText('Voted submission')).toBeTruthy()
    expect(await screen.findByText('Voted comment')).toBeTruthy()
    const urls = fetchMock.mock.calls.map((call) => call[0])
    expect(urls.some((u) => u.endsWith(`/users/${FIRST.userId}/upvoted/submissions`))).toBe(true)
    expect(urls.some((u) => u.endsWith(`/users/${FIRST.userId}/upvoted/comments`))).toBe(true)
  })

  it('links a comment to its page, its author and its submission', async () => {
    mockFetchByUrl((url) =>
      url.endsWith('/upvoted/submissions') ? jsonResponse(200, []) : jsonResponse(200, [comment()]),
    )

    renderPage(<UpvotedPage />)

    expect((await screen.findByRole('link', { name: 'Parent submission' })).getAttribute('href')).toBe('/submissions/7')
    expect(screen.getByRole('link', { name: 'bob' }).getAttribute('href')).toBe('/users/9')
    expect(screen.getByRole('link', { name: /fa|ara|segon|minut/i }).getAttribute('href')).toBe('/comments/21')
  })

  it('shows an empty state per section', async () => {
    mockFetch(jsonResponse(200, []))
    renderPage(<UpvotedPage />)
    expect(await screen.findByText('No has votat cap submission.')).toBeTruthy()
    expect(await screen.findByText('No has votat cap comentari.')).toBeTruthy()
  })

  it('keeps one section working when the other one fails', async () => {
    mockFetchByUrl((url) =>
      url.endsWith('/upvoted/submissions')
        ? jsonResponse(500, { message: 'Boom' })
        : jsonResponse(200, [comment({ body: 'Still here' })]),
    )

    renderPage(<UpvotedPage />)

    expect(await screen.findByText('Still here')).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toContain('Boom')
  })
})
