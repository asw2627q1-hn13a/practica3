import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import { USERS } from '@/config/users.js'
import CommentPage from '@/pages/CommentPage.jsx'
import { jsonResponse, mockFetchByUrl } from '../helpers.js'

const [FIRST] = USERS

function comment(overrides = {}) {
  return {
    id: 21,
    body: 'parent comment',
    points: 3,
    user: { id: 2, username: 'alice' },
    submission_id: 7,
    parent_id: null,
    created_at: '2026-12-01T10:00:00Z',
    submission: { id: 7, title: 'The submission' },
    replies: [],
    ...overrides,
  }
}

/**
 * Fake API for the page. `answers` are the successive answers of GET /comments/21
 * (the last one is repeated); `favorites` are the ids the active user has favorited.
 * Returns the mock, whose calls tell what the page requested.
 */
function mockApi({ answers = [jsonResponse(200, comment())], favorites = [], extra = () => null } = {}) {
  let gets = 0
  return mockFetchByUrl((url, init) => {
    const fromTest = extra(url, init)
    if (fromTest) return fromTest
    if (url.includes('/favorites/comments')) return jsonResponse(200, favorites.map((id) => ({ id })))
    return answers[Math.min(gets++, answers.length - 1)]
  })
}

/** The calls to the API that are not the list of favorites. */
const callsMatching = (fetchMock, test) =>
  fetchMock.mock.calls.filter(([url, init]) => test(url, init ?? {}))

/** Renders the comment page at /comments/:id (the id is read from the URL). */
function renderComment(url = '/comments/21') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/comments/:id" element={<CommentPage />} />
        <Route path="/submissions/:id" element={<p>submission page</p>} />
        <Route path="/users/:id" element={<p>profile page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CommentPage (FE-13)', () => {
  beforeEach(() => {
    localStorage.clear()
    setActiveApiKey(FIRST.apiKey)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the comment of the URL and links back to its submission', async () => {
    const fetchMock = mockApi()

    renderComment()

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'comentari' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'alice' }).getAttribute('href')).toBe('/users/2')
    const backLink = screen.getByRole('link', { name: 'The submission' })
    expect(backLink.getAttribute('href')).toBe('/submissions/7')
    expect(screen.queryByRole('link', { name: 'pare' })).toBeNull()

    const [get] = callsMatching(fetchMock, (u) => u.includes('/comments/21') && !u.includes('/favorites'))
    expect(get[0]).toMatch(/\/comments\/21$/)
  })

  it('links to the parent comment when the comment is a reply', async () => {
    mockApi({ answers: [jsonResponse(200, comment({ parent_id: 20 }))] })

    renderComment()

    await screen.findByText('parent comment')
    expect(screen.getByRole('link', { name: 'pare' }).getAttribute('href')).toBe('/comments/20')
    expect(screen.getByRole('link', { name: 'The submission' }).getAttribute('href')).toBe('/submissions/7')
  })

  it('renders the subtree of replies recursively', async () => {
    mockApi({
      answers: [
        jsonResponse(
          200,
          comment({
            replies: [
              {
                id: 22,
                body: 'a reply',
                points: 1,
                user: { id: 3, username: 'bob' },
                created_at: '2026-12-01T11:00:00Z',
                replies: [
                  {
                    id: 23,
                    body: 'a nested reply',
                    points: 0,
                    user: { id: 4, username: 'carol' },
                    created_at: '2026-12-01T12:00:00Z',
                    replies: [],
                  },
                ],
              },
            ],
          }),
        ),
      ],
    })

    renderComment()

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByText('a reply')).toBeTruthy()
    expect(screen.getByText('a nested reply')).toBeTruthy()
    expect(screen.getByText('carol')).toBeTruthy()
  })

  it('says the comment does not exist on a 404, without a retry button', async () => {
    const fetchMock = mockApi({
      answers: [jsonResponse(404, { error: 'not_found', message: 'Comment with id=21 not found' })],
    })

    renderComment()

    expect(await screen.findByText('Aquest comentari no existeix.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'comentari' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Torna-ho a provar' })).toBeNull()
    expect(callsMatching(fetchMock, (u) => /\/comments\/21$/.test(u))).toHaveLength(1)
  })

  it('shows other errors with a retry button that refetches', async () => {
    const fetchMock = mockApi({
      answers: [
        jsonResponse(500, { error: 'internal_server_error', message: 'Server error' }),
        jsonResponse(200, comment({ body: 'recovered' })),
      ],
    })

    renderComment()

    const retry = await screen.findByRole('button', { name: 'Torna-ho a provar' })
    fireEvent.click(retry)

    expect(await screen.findByText('recovered')).toBeTruthy()
    expect(callsMatching(fetchMock, (u) => /\/comments\/21$/.test(u))).toHaveLength(2)
  })

  describe('actions on the comments (FE-11, FE-12, FE-17)', () => {
    const reply = {
      id: 22,
      body: 'a reply',
      points: 0,
      user: { id: 3, username: 'bob' },
      created_at: '2026-12-01T11:00:00Z',
      replies: [],
    }

    it('replies to the comment and shows the subtree loaded again, in the background', async () => {
      const newReply = { ...reply, id: 30, body: 'my answer' }
      const fetchMock = mockApi({
        answers: [jsonResponse(200, comment()), jsonResponse(200, comment({ replies: [newReply] }))],
        extra: (url) => (url.endsWith('/comments/21/replies') ? jsonResponse(201, newReply) : null),
      })
      renderComment()

      fireEvent.click(await screen.findByRole('button', { name: 'respon' }))
      const box = screen.getByRole('textbox', { name: 'Resposta a alice' })
      fireEvent.change(box, { target: { value: 'my answer' } })
      fireEvent.submit(box.closest('form'))

      expect(await screen.findByText('my answer', { selector: '.comment__body' })).toBeTruthy()
      const [post] = callsMatching(fetchMock, (u, i) => i.method === 'POST' && u.endsWith('/comments/21/replies'))
      expect(JSON.parse(post[1].body)).toEqual({ body: 'my answer' })
      expect(post[1].headers['X-API-KEY']).toBe(FIRST.apiKey)
      expect(screen.queryByRole('status')).toBeNull() // it never went back to "Carregant…"
    })

    it('keeps the subtree and shows the error when the reload after a reply fails, and retry recovers', async () => {
      const newReply = { ...reply, id: 30, body: 'my answer' }
      const fetchMock = mockApi({
        answers: [
          jsonResponse(200, comment()),
          jsonResponse(500, { error: 'internal_server_error', message: 'Reload failed' }),
          jsonResponse(200, comment({ replies: [newReply] })),
        ],
        extra: (url) => (url.endsWith('/comments/21/replies') ? jsonResponse(201, newReply) : null),
      })
      renderComment()

      fireEvent.click(await screen.findByRole('button', { name: 'respon' }))
      const box = screen.getByRole('textbox', { name: 'Resposta a alice' })
      fireEvent.change(box, { target: { value: 'my answer' } })
      fireEvent.submit(box.closest('form'))

      expect((await screen.findByRole('alert')).textContent).toContain('Reload failed')
      expect(screen.getByText('parent comment')).toBeTruthy() // the subtree did not disappear

      fireEvent.click(screen.getByRole('button', { name: 'Torna-ho a provar' }))

      expect(await screen.findByText('my answer', { selector: '.comment__body' })).toBeTruthy()
      expect(screen.queryByRole('alert')).toBeNull()
      expect(callsMatching(fetchMock, (u) => /\/comments\/21$/.test(u))).toHaveLength(3)
    })

    it('can reply to a comment of the subtree', async () => {
      const fetchMock = mockApi({
        answers: [jsonResponse(200, comment({ replies: [reply] }))],
        extra: (url) => (url.endsWith('/comments/22/replies') ? jsonResponse(201, reply) : null),
      })
      renderComment()

      await screen.findByText('a reply')
      fireEvent.click(screen.getAllByRole('button', { name: 'respon' })[1])
      const box = screen.getByRole('textbox', { name: 'Resposta a bob' })
      fireEvent.change(box, { target: { value: 'Jo també' } })
      fireEvent.submit(box.closest('form'))

      await waitFor(() =>
        expect(callsMatching(fetchMock, (u, i) => i.method === 'POST' && u.endsWith('/comments/22/replies'))).toHaveLength(1),
      )
      // Wait for the form to close and the background reload to finish before the test ends.
      await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Resposta a bob' })).toBeNull())
      await waitFor(() => expect(callsMatching(fetchMock, (u) => /\/comments\/21$/.test(u))).toHaveLength(2))
    })

    it('only the author sees "edita", and editing sends PUT and shows the new text', async () => {
      const own = comment({ user: { id: FIRST.userId, username: 'raul' }, replies: [reply] })
      const fetchMock = mockApi({
        answers: [jsonResponse(200, own), jsonResponse(200, { ...own, body: 'Text nou' })],
        extra: (url, init) => (init?.method === 'PUT' && url.endsWith('/comments/21') ? jsonResponse(200, { ...own, body: 'Text nou' }) : null),
      })
      renderComment()

      await screen.findByText('a reply')
      expect(screen.getAllByRole('button', { name: 'edita' })).toHaveLength(1) // not on bob's reply
      fireEvent.click(screen.getByRole('button', { name: 'edita' }))
      fireEvent.change(screen.getByRole('textbox', { name: 'Edita el comentari' }), { target: { value: 'Text nou' } })
      fireEvent.click(screen.getByRole('button', { name: 'desa' }))

      expect(await screen.findByText('Text nou', { selector: '.comment__body' })).toBeTruthy()
      const [put] = callsMatching(fetchMock, (u, i) => i.method === 'PUT')
      expect(put[0]).toMatch(/\/comments\/21$/)
      expect(JSON.parse(put[1].body)).toEqual({ body: 'Text nou' })
    })

    it('does not show "edita" on comments of other users, and never "esborra"', async () => {
      mockApi({ answers: [jsonResponse(200, comment({ replies: [reply] }))] })
      renderComment()

      await screen.findByText('a reply')

      expect(screen.queryByRole('button', { name: 'edita' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'esborra' })).toBeNull()
    })

    it('shows the favorite state of every comment of the subtree', async () => {
      mockApi({ answers: [jsonResponse(200, comment({ replies: [reply] }))], favorites: [22] })
      renderComment()

      await screen.findByText('a reply')
      await screen.findByRole('button', { name: 'treu de preferits' })
      expect(screen.getByText('a reply').closest('li').textContent).toContain('treu de preferits')
      expect(screen.getAllByRole('button', { name: 'afegeix a preferits' })).toHaveLength(1)
    })

    it('marking the comment as a favorite sends POST and changes its button', async () => {
      const fetchMock = mockApi({
        extra: (url, init) => (init?.method === 'POST' && url.endsWith('/comments/21/favorites') ? jsonResponse(201, { favorited: true }) : null),
      })
      renderComment()

      fireEvent.click(await screen.findByRole('button', { name: 'afegeix a preferits' }))

      expect(await screen.findByRole('button', { name: 'treu de preferits' })).toBeTruthy()
      const [post] = callsMatching(fetchMock, (u, i) => i.method === 'POST')
      expect(post[1].headers['X-API-KEY']).toBe(FIRST.apiKey)
    })
  })
})
