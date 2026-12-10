import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import SubmissionList from '@/components/SubmissionList.jsx'
import { USERS } from '@/config/users.js'
import { VotesProvider } from '@/features/votes/VotesProvider.jsx'
import SubmissionDetailPage from '@/pages/SubmissionDetailPage.jsx'
import { jsonResponse } from '../../helpers.js'

const [FIRST, SECOND] = USERS

const submission = (over = {}) => ({
  id: 1,
  title: 'Sample submission',
  url: 'https://example.com',
  domain: 'example.com',
  text: null,
  submission_type: 'url',
  points: 5,
  comments_count: 0,
  user: { id: 9, username: 'alice' },
  created_at: '2026-12-01T10:00:00Z',
  ...over,
})

const comment = (over = {}) => ({
  id: 10,
  body: 'a comment',
  points: 3,
  user: { id: 9, username: 'bob' },
  created_at: '2026-12-01T11:00:00Z',
  replies: [],
  ...over,
})

/**
 * Fake API: `routes` maps "METHOD /path" (without the base URL) to a Response, or to a
 * function returning one. The votes of the user come from /upvoted/*, empty by default.
 */
function fakeApi(routes = {}) {
  const fetchMock = vi.fn(async (url, init) => {
    const { pathname } = new URL(url)
    const key = `${init.method} ${pathname.replace(/^.*\/api\/v1/, '')}`
    const answer =
      routes[key] ?? (/\/upvoted\//.test(pathname) ? jsonResponse(200, []) : jsonResponse(404, { error: 'not_found', message: key }))
    return (typeof answer === 'function' ? answer() : answer).clone()
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const callsTo = (fetchMock, method, suffix) =>
  fetchMock.mock.calls.filter(([url, init]) => init.method === method && new URL(url).pathname.endsWith(suffix))

const renderList = (items) =>
  render(
    <MemoryRouter>
      <VotesProvider>
        <SubmissionList submissions={items} />
      </VotesProvider>
    </MemoryRouter>,
  )

beforeEach(() => {
  localStorage.clear()
  setActiveApiKey(FIRST.apiKey)
})

describe('Votes on submissions (FE-16)', () => {
  it('shows the vote arrow on other users\' submissions but not on the own ones', async () => {
    fakeApi()
    renderList([
      submission({ id: 1, title: 'By alice' }),
      submission({ id: 2, title: 'By me', user: { id: FIRST.userId, username: 'me' } }),
    ])

    const rows = screen.getAllByRole('listitem')
    expect(await within(rows[0]).findByRole('button', { name: /^Vota\b/ })).toBeTruthy()
    expect(within(rows[1]).queryByRole('button')).toBeNull()
  })

  it('votes: the points go up by one at once and are then the ones of the API', async () => {
    const fetchMock = fakeApi({ 'POST /submissions/1/votes': jsonResponse(200, { points: 6 }) })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false)) // the votes of the user are loaded
    fireEvent.click(arrow)

    expect(screen.getByText(/6 punts/)).toBeTruthy()
    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
    const [url, init] = callsTo(fetchMock, 'POST', '/submissions/1/votes')[0]
    expect(url).toMatch(/\/submissions\/1\/votes$/)
    expect(init.headers['X-API-KEY']).toBe(FIRST.apiKey)
  })

  it('unvotes a submission the user had already voted (loaded from /upvoted/submissions)', async () => {
    const fetchMock = fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission({ points: 6 })]),
      'DELETE /submissions/1/votes': jsonResponse(200, { points: 5 }),
    })
    renderList([submission({ points: 6 })])

    const arrow = await screen.findByRole('button', { name: /^Desvota\b/ })
    fireEvent.click(arrow)

    expect(screen.getByText(/5 punts/)).toBeTruthy()
    expect(await screen.findByRole('button', { name: /^Vota\b/ })).toBeTruthy()
    expect(callsTo(fetchMock, 'DELETE', '/submissions/1/votes')).toHaveLength(1)
  })

  it('goes back to the previous state and shows the message when the API refuses the vote', async () => {
    fakeApi({
      'POST /submissions/1/votes': jsonResponse(403, { error: 'forbidden', message: 'Cannot vote your own content' }),
    })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect((await screen.findByRole('alert')).textContent).toBe('Cannot vote your own content')
    expect(screen.getByText(/5 punts/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Vota\b/ })).toBeTruthy()
  })

  it('a 409 on a vote means it was already voted: the arrow shows it and the points do not change', async () => {
    fakeApi({ 'POST /submissions/1/votes': jsonResponse(409, { error: 'conflict', message: 'Already voted' }) })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect((await screen.findByRole('alert')).textContent).toBe('Already voted')
    expect(screen.getByText(/5 punts/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })

  it('keeps working when the list of votes cannot be loaded', async () => {
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(500, { message: 'Boom' }),
      'POST /submissions/1/votes': jsonResponse(200, { points: 6 }),
    })
    renderList([submission()])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })

  it('ends in the error state, and keeps working, when the list of votes is not a list', async () => {
    // Regression: a body that is not an array made `.map` throw inside the first callback of
    // `.then(ok, error)`, which the second callback does not catch (unhandled error, flaky tests).
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, submission()),
      'POST /submissions/1/votes': jsonResponse(200, { points: 6 }),
    })
    renderList([submission()])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
    await new Promise((resolve) => setTimeout(resolve, 0))
    process.off('unhandledRejection', unhandled)
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('answers a repeated vote with a 409 when the list of votes could not be loaded: the arrow shows it is voted', async () => {
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(500, { message: 'Boom' }),
      'POST /submissions/1/votes': jsonResponse(409, { error: 'conflict', message: 'Already voted' }),
    })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect((await screen.findByRole('alert')).textContent).toBe('Already voted')
    expect(screen.getByText(/5 punts/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })

  it.each([
    [404, 'Vote not found'],
    [409, 'Not voted'],
  ])('a %i on an unvote means it was not voted: the arrow goes back to "Vota" and the points do not change', async (status, message) => {
    const fetchMock = fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission({ points: 6 })]),
      'DELETE /submissions/1/votes': jsonResponse(status, { error: 'error', message }),
    })
    renderList([submission({ points: 6 })])

    fireEvent.click(await screen.findByRole('button', { name: /^Desvota\b/ }))

    expect((await screen.findByRole('alert')).textContent).toBe(message)
    expect(screen.getByText(/6 punts/)).toBeTruthy()
    const arrow = screen.getByRole('button', { name: /^Vota\b/ })
    expect(callsTo(fetchMock, 'DELETE', '/submissions/1/votes')).toHaveLength(1)

    // it can be voted again without reloading the page
    await waitFor(() => expect(arrow.disabled).toBe(false))
  })

  it('keeps the arrow as "Desvota" when an unvote fails for another reason (e.g. a 500)', async () => {
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission({ points: 6 })]),
      'DELETE /submissions/1/votes': jsonResponse(500, { error: 'server_error', message: 'Boom' }),
    })
    renderList([submission({ points: 6 })])

    fireEvent.click(await screen.findByRole('button', { name: /^Desvota\b/ }))

    expect((await screen.findByRole('alert')).textContent).toBe('Boom')
    expect(screen.getByText(/6 punts/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })

  it('names each arrow after its item, for screen readers', async () => {
    fakeApi({ 'GET /users/1/upvoted/submissions': jsonResponse(200, [submission({ id: 2, title: 'Second one' })]) })
    renderList([submission({ id: 1, title: 'First one' }), submission({ id: 2, title: 'Second one' })])

    expect(await screen.findByRole('button', { name: 'Vota: First one' })).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Desvota: Second one' })).toBeTruthy()
  })

  it('loads the votes again, and shows the arrows of the new user, when the active user changes', async () => {
    const fetchMock = fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission()]),
      'GET /users/4/upvoted/submissions': jsonResponse(200, []),
    })
    renderList([submission(), submission({ id: 2, title: 'By second', user: { id: SECOND.userId, username: 'second' } })])

    expect(await screen.findAllByRole('button', { name: /^Desvota\b/ })).toHaveLength(1)

    act(() => setActiveApiKey(SECOND.apiKey))

    await waitFor(() => expect(screen.queryByRole('button', { name: /^Desvota\b/ })).toBeNull())
    expect(await screen.findAllByRole('button', { name: /^Vota\b/ })).toHaveLength(1) // not its own submission
    expect(callsTo(fetchMock, 'GET', '/users/4/upvoted/submissions')).toHaveLength(1)
  })

  it('does not show arrows (nor ask for the votes) when there is no known active user', () => {
    setActiveApiKey('not-a-hardcoded-key')
    const fetchMock = fakeApi()
    renderList([submission()])

    expect(screen.queryByRole('button')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not show arrows without a VotesProvider', () => {
    const fetchMock = fakeApi()
    render(
      <MemoryRouter>
        <SubmissionList submissions={[submission()]} />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('Votes on comments (FE-16)', () => {
  const renderDetail = () =>
    render(
      <MemoryRouter initialEntries={['/submissions/1']}>
        <VotesProvider>
          <Routes>
            <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
          </Routes>
        </VotesProvider>
      </MemoryRouter>,
    )

  const tree = (over = {}) =>
    submission({
      user: { id: FIRST.userId, username: 'me' }, // the submission is mine: only the comments can be voted
      comments: [
        comment({
          replies: [comment({ id: 11, body: 'my reply', user: { id: FIRST.userId, username: 'me' }, points: 1 })],
        }),
      ],
      ...over,
    })

  it('shows the points of the comments, the arrow on other users\' comments only', async () => {
    fakeApi({ 'GET /submissions/1': jsonResponse(200, tree()) })
    renderDetail()

    expect(await screen.findByText('3 punts')).toBeTruthy()
    expect(screen.getByText('1 punt')).toBeTruthy()
    expect(await screen.findAllByRole('button', { name: /^Vota\b/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Vota: comentari de bob' })).toBeTruthy()
  })

  it('votes a comment and shows its new points', async () => {
    const fetchMock = fakeApi({
      'GET /submissions/1': jsonResponse(200, tree()),
      'POST /comments/10/votes': jsonResponse(200, { points: 4 }),
    })
    renderDetail()

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(screen.getByText('4 punts')).toBeTruthy()
    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
    expect(callsTo(fetchMock, 'POST', '/comments/10/votes')).toHaveLength(1)
  })

  it('shows as voted the comments that come in /upvoted/comments, also in a new visit of the page', async () => {
    fakeApi({
      'GET /submissions/1': jsonResponse(200, tree()),
      'GET /users/1/upvoted/comments': jsonResponse(200, [comment()]),
    })
    renderDetail()

    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })
})
