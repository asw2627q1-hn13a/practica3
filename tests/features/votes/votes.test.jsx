import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import SubmissionList from '@/components/SubmissionList.jsx'
import { USERS } from '@/config/users.js'
import { VotesProvider } from '@/features/votes/VotesProvider.jsx'
import CommentPage from '@/pages/CommentPage.jsx'
import CommentsPage from '@/pages/CommentsPage.jsx'
import UpvotedPage from '@/features/privateLists/UpvotedPage.jsx'
import SearchPage from '@/pages/SearchPage.jsx'
import SubmissionDetailPage from '@/pages/SubmissionDetailPage.jsx'
import ThreadsPage from '@/pages/ThreadsPage.jsx'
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
    return (await (typeof answer === 'function' ? answer() : answer)).clone()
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

  it('ignores a second click in the same tick: only one request is sent and the points go up once', async () => {
    const fetchMock = fakeApi({ 'POST /submissions/1/votes': jsonResponse(200, { points: 6 }) })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    // Both clicks run before React renders again, so `pending` is still false in the second one.
    act(() => {
      arrow.click()
      arrow.click()
    })

    expect(screen.getByText(/6 punts/)).toBeTruthy()
    expect(await screen.findByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
    expect(callsTo(fetchMock, 'POST', '/submissions/1/votes')).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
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

describe('Votes on submission header without points (FE-16)', () => {
  it('does not show "undefined punts" when the answer has no points', async () => {
    const { points: _points, ...withoutPoints } = submission({ user: { id: FIRST.userId, username: 'me' }, comments: [] })
    fakeApi({ 'GET /submissions/1': jsonResponse(200, withoutPoints) })
    render(
      <MemoryRouter initialEntries={['/submissions/1']}>
        <VotesProvider>
          <Routes>
            <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
          </Routes>
        </VotesProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Sample submission')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/undefined/)
  })
})

describe('Votes on comments in threads, comments and comment pages (FE-16)', () => {
  const other = (over = {}) => comment({ id: 20, body: 'comment of bob', points: 3, ...over })

  const renderAt = (path, routePath, page) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <VotesProvider>
          <Routes>
            <Route path={routePath} element={page} />
          </Routes>
        </VotesProvider>
      </MemoryRouter>,
    )

  async function voteAndUnvote(fetchMock, id) {
    const arrow = await screen.findByRole('button', { name: /^Vota: comentari de bob/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(screen.getByText('4 punts')).toBeTruthy()
    const voted = await screen.findByRole('button', { name: /^Desvota: comentari de bob/ })
    expect(callsTo(fetchMock, 'POST', `/comments/${id}/votes`)).toHaveLength(1)

    await waitFor(() => expect(voted.disabled).toBe(false))
    fireEvent.click(voted)

    expect(screen.getByText('3 punts')).toBeTruthy()
    expect(await screen.findByRole('button', { name: /^Vota: comentari de bob/ })).toBeTruthy()
    expect(callsTo(fetchMock, 'DELETE', `/comments/${id}/votes`)).toHaveLength(1)
  }

  const voteRoutes = (id) => ({
    [`POST /comments/${id}/votes`]: jsonResponse(200, { points: 4 }),
    [`DELETE /comments/${id}/votes`]: jsonResponse(200, { points: 3 }),
  })

  it('votes and unvotes a comment of the list of recent comments (/comments)', async () => {
    const fetchMock = fakeApi({ 'GET /comments': jsonResponse(200, [other()]), ...voteRoutes(20) })
    renderAt('/comments', '/comments', <CommentsPage />)

    await voteAndUnvote(fetchMock, 20)
  })

  it('does not show the arrow on the own comments of /comments', async () => {
    fakeApi({ 'GET /comments': jsonResponse(200, [other({ user: { id: FIRST.userId, username: 'me' } })]) })
    renderAt('/comments', '/comments', <CommentsPage />)

    expect(await screen.findByText('comment of bob')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Vota/ })).toBeNull()
  })

  it('votes and unvotes a reply received in /threads', async () => {
    const thread = comment({
      id: 19,
      body: 'my comment',
      points: 9,
      user: { id: FIRST.userId, username: 'me' },
      replies: [other()],
    })
    const fetchMock = fakeApi({ [`GET /users/${FIRST.userId}/threads`]: jsonResponse(200, [thread]), ...voteRoutes(20) })
    renderAt('/threads', '/threads', <ThreadsPage />)

    await voteAndUnvote(fetchMock, 20)
    // my own comment, the root of the thread, has no arrow
    expect(screen.queryByRole('button', { name: /^Vota: comentari de me/ })).toBeNull()
  })

  it('votes and unvotes the comment, and a reply of its subtree, in /comments/:id', async () => {
    const root = comment({ id: 18, body: 'root of bob', user: { id: 9, username: 'bob' }, points: 7, replies: [other()] })
    const fetchMock = fakeApi({
      'GET /comments/18': jsonResponse(200, root),
      'POST /comments/18/votes': jsonResponse(200, { points: 8 }),
      ...voteRoutes(20),
    })
    renderAt('/comments/18', '/comments/:id', <CommentPage />)

    // the root comment
    const rootArrow = await screen.findAllByRole('button', { name: /^Vota: comentari de bob/ })
    expect(rootArrow).toHaveLength(2)
    await waitFor(() => expect(rootArrow[0].disabled).toBe(false))
    fireEvent.click(rootArrow[0])
    expect(screen.getByText('8 punts')).toBeTruthy()
    expect(callsTo(fetchMock, 'POST', '/comments/18/votes')).toHaveLength(1)
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Vota: comentari de bob/ })).toHaveLength(1))

    // the reply (the arrow that is still "Vota")
    const replyArrow = screen.getByRole('button', { name: /^Vota: comentari de bob/ })
    await waitFor(() => expect(replyArrow.disabled).toBe(false))
    fireEvent.click(replyArrow)
    expect(screen.getByText('4 punts')).toBeTruthy()
    expect(callsTo(fetchMock, 'POST', '/comments/20/votes')).toHaveLength(1)
  })

  it('shows as voted, in /comments/:id, the comments of /upvoted/comments', async () => {
    fakeApi({
      'GET /comments/20': jsonResponse(200, other()),
      [`GET /users/${FIRST.userId}/upvoted/comments`]: jsonResponse(200, [other()]),
    })
    renderAt('/comments/20', '/comments/:id', <CommentPage />)

    expect(await screen.findByRole('button', { name: /^Desvota: comentari de bob/ })).toBeTruthy()
  })
})

describe('Unvoting in /upvoted (FE-16)', () => {
  const renderUpvoted = () =>
    render(
      <MemoryRouter initialEntries={['/upvoted']}>
        <VotesProvider>
          <UpvotedPage />
        </VotesProvider>
      </MemoryRouter>,
    )

  it('takes the submission out of the list once the unvote is accepted', async () => {
    const fetchMock = fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission(), submission({ id: 2, title: 'Other one' })]),
      'DELETE /submissions/1/votes': jsonResponse(200, { points: 4 }),
    })
    renderUpvoted()

    const arrow = await screen.findByRole('button', { name: 'Desvota: Sample submission' })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    await waitFor(() => expect(screen.queryByText('Sample submission')).toBeNull())
    expect(screen.getByText('Other one')).toBeTruthy()
    expect(callsTo(fetchMock, 'DELETE', '/submissions/1/votes')).toHaveLength(1)
  })

  it('shows the empty message when the last submission is unvoted', async () => {
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission()]),
      'DELETE /submissions/1/votes': jsonResponse(200, { points: 4 }),
    })
    renderUpvoted()

    const arrow = await screen.findByRole('button', { name: /^Desvota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(await screen.findByText('No has votat cap submission.')).toBeTruthy()
  })

  it('takes the comment out of the list once the unvote is accepted', async () => {
    fakeApi({
      'GET /users/1/upvoted/comments': jsonResponse(200, [comment({ submission: { id: 1, title: 'S' } })]),
      'DELETE /comments/10/votes': jsonResponse(200, { points: 2 }),
    })
    renderUpvoted()

    const arrow = await screen.findByRole('button', { name: /^Desvota: comentari de bob/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect(await screen.findByText('No has votat cap comentari.')).toBeTruthy()
  })

  it('keeps the row, with the message, when the unvote is refused', async () => {
    fakeApi({
      'GET /users/1/upvoted/submissions': jsonResponse(200, [submission()]),
      'DELETE /submissions/1/votes': jsonResponse(500, { error: 'server_error', message: 'Boom' }),
    })
    renderUpvoted()

    const arrow = await screen.findByRole('button', { name: /^Desvota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)

    expect((await screen.findByRole('alert')).textContent).toBe('Boom')
    expect(screen.getByText('Sample submission')).toBeTruthy()
  })
})

describe('Changing the active user while a vote is shown (FE-16)', () => {
  it('does not show to the new user the error of the previous one', async () => {
    fakeApi({ 'POST /submissions/1/votes': jsonResponse(500, { error: 'server_error', message: 'Boom' }) })
    renderList([submission()])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)
    expect((await screen.findByRole('alert')).textContent).toBe('Boom')

    act(() => setActiveApiKey(SECOND.apiKey))

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })

  it('does not leave the arrow blocked for the new user while the request of the previous one is running', async () => {
    let finish
    const slow = new Promise((resolve) => {
      finish = resolve
    })
    const fetchMock = fakeApi({
      'POST /submissions/1/votes': () => slow,
    })
    renderList([submission({ points: 5 })])

    const arrow = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(arrow.disabled).toBe(false))
    fireEvent.click(arrow)
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/submissions/1/votes')).toHaveLength(1))

    act(() => setActiveApiKey(SECOND.apiKey))

    const next = await screen.findByRole('button', { name: /^Vota\b/ })
    await waitFor(() => expect(next.disabled).toBe(false))
    expect(screen.getByText(/5 punts/)).toBeTruthy() // not the optimistic +1 of the previous user

    // The new user can vote at once: the request of the previous one does not hold the guard.
    fireEvent.click(next)
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/submissions/1/votes')).toHaveLength(2))

    // The answer of the first user arrives late: it changes nothing for the new one.
    await act(async () => finish(jsonResponse(200, { points: 6 })))
    expect(screen.getByRole('button', { name: /^Desvota\b/ })).toBeTruthy()
  })
})

describe('Listings without points (FE-16)', () => {
  it('does not show "undefined punts" in a listing nor in the search results', async () => {
    const { points: _points, ...withoutPoints } = submission()
    fakeApi({ 'GET /submissions': jsonResponse(200, [withoutPoints]) })
    renderList([withoutPoints])
    expect(await screen.findByText('Sample submission')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/undefined/)
    expect(document.body.textContent).toMatch(/per alice/)
  })

  it('does not show "undefined punts" in the search results', async () => {
    const { points: _points, ...withoutPoints } = submission()
    fakeApi({ 'GET /submissions': jsonResponse(200, [withoutPoints]) })
    render(
      <MemoryRouter initialEntries={['/search?q=sample']}>
        <VotesProvider>
          <Routes>
            <Route path="/search" element={<SearchPage />} />
          </Routes>
        </VotesProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Sample submission')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/undefined/)
  })
})
