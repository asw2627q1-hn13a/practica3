import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import { USERS } from '@/config/users.js'
import SubmissionDetailPage from '@/pages/SubmissionDetailPage.jsx'
import { callOf, jsonResponse, mockFetch, mockFetchByUrl } from '../helpers.js'

function submission(overrides = {}) {
  return {
    id: 1,
    title: 'Show HN: a thing',
    url: 'https://example.com/thing',
    domain: 'example.com',
    submission_type: 'url',
    text: null,
    points: 42,
    comments_count: 2,
    user: { id: 2, username: 'alice' },
    created_at: '2026-12-01T10:00:00Z',
    comments: [],
    ...overrides,
  }
}

/** Renders the detail page at /submissions/:id (the id is read from the URL). */
function renderDetail(url = '/submissions/1') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
        <Route path="/users/:id" element={<p>profile</p>} />
        <Route path="/comments/:id" element={<p>comment</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SubmissionDetailPage (FE-08)', () => {
  it('shows the submission and its comments', async () => {
    mockFetch(
      jsonResponse(
        200,
        submission({
          comments: [
            {
              id: 10,
              body: 'first comment',
              user: { id: 3, username: 'bob' },
              created_at: '2026-12-01T11:00:00Z',
              replies: [],
            },
          ],
        }),
      ),
    )

    renderDetail()

    expect(await screen.findByRole('heading', { name: /a thing/i })).toBeTruthy()
    expect(screen.getByText('first comment')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'bob' }).getAttribute('href')).toBe('/users/3')
  })

  it('renders nested replies recursively', async () => {
    mockFetch(
      jsonResponse(
        200,
        submission({
          comments: [
            {
              id: 10,
              body: 'parent comment',
              user: { id: 3, username: 'bob' },
              created_at: '2026-12-01T11:00:00Z',
              replies: [
                {
                  id: 11,
                  body: 'nested reply',
                  user: { id: 4, username: 'carol' },
                  created_at: '2026-12-01T12:00:00Z',
                  replies: [],
                },
              ],
            },
          ],
        }),
      ),
    )

    renderDetail()

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByText('nested reply')).toBeTruthy()
    expect(screen.getByText('carol')).toBeTruthy()
  })

  it('shows an empty state when there are no comments', async () => {
    mockFetch(jsonResponse(200, submission({ comments_count: 0, comments: [] })))

    renderDetail()

    expect(await screen.findByText(/encara no hi ha comentaris/i)).toBeTruthy()
  })

  it('shows an error with a retry button that refetches', async () => {
    const fetchMock = mockFetch(
      jsonResponse(500, { error: 'internal_server_error', message: 'Boom' }),
      jsonResponse(200, submission({ title: 'recovered' })),
    )

    renderDetail()

    const retry = await screen.findByRole('button', { name: 'Torna-ho a provar' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)

    await waitFor(() => expect(screen.getByRole('heading', { name: /recovered/i })).toBeTruthy())
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('Edit and delete own comment (FE-12)', () => {
  const [OWNER] = USERS
  const own = {
    id: 30,
    body: 'Text original',
    user: { id: OWNER.userId, username: 'alice' },
    created_at: '2026-12-01T11:00:00Z',
    replies: [],
  }

  /**
   * Fake API that answers by method and path (not by call order, so other
   * requests of the page do not move them) and records every request.
   * `comments` is the tree returned by GET /submissions/1, which can change.
   */
  function fakeApi(state) {
    const calls = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const path = new URL(url).pathname.replace(/^\/api\/v1/, '')
        const body = init.body ? JSON.parse(init.body) : undefined
        calls.push({ method: init.method, path, body, apiKey: init.headers['X-API-KEY'] })

        if (init.method === 'GET' && path === '/submissions/1') {
          return jsonResponse(200, submission({ comments: state.comments }))
        }
        if (init.method === 'PUT' && path === '/comments/30') {
          state.comments = [{ ...own, body: body.body }]
          return jsonResponse(200, state.comments[0])
        }
        if (init.method === 'DELETE' && path === '/comments/30') {
          state.comments = []
          return new Response(null, { status: 204 })
        }
        return jsonResponse(200, [])
      }),
    )
    return calls
  }

  it('edits the comment with PUT and shows the tree loaded again', async () => {
    setActiveApiKey(OWNER.apiKey)
    const calls = fakeApi({ comments: [own] })
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'edita' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Edita el comentari' }), { target: { value: 'Text nou' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect(await screen.findByText('Text nou', { selector: '.comment__body' })).toBeTruthy()
    expect(calls.find((call) => call.method === 'PUT')).toEqual({
      method: 'PUT',
      path: '/comments/30',
      body: { body: 'Text nou' },
      apiKey: OWNER.apiKey,
    })
    expect(calls.filter((call) => call.method === 'GET' && call.path === '/submissions/1')).toHaveLength(2)
  })

  it('deletes the comment with DELETE and shows the tree loaded again', async () => {
    setActiveApiKey(OWNER.apiKey)
    vi.stubGlobal('confirm', vi.fn(() => true))
    const calls = fakeApi({ comments: [own] })
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'esborra' }))

    expect(await screen.findByText('Encara no hi ha comentaris.')).toBeTruthy()
    expect(calls.some((call) => call.method === 'DELETE' && call.path === '/comments/30')).toBe(true)
    expect(calls.filter((call) => call.method === 'GET' && call.path === '/submissions/1')).toHaveLength(2)
  })
})

describe('Comment and reply (FE-11)', () => {
  const bobComment = {
    id: 10,
    body: 'first comment',
    user: { id: 3, username: 'bob' },
    created_at: '2026-12-01T11:00:00Z',
    replies: [],
  }
  const newComment = { id: 20, body: 'Molt bon article', user: { id: 2, username: 'alice' }, replies: [] }

  it('adds a comment to the submission and shows the new tree', async () => {
    setActiveApiKey('key-alice')
    const fetchMock = mockFetch(
      jsonResponse(200, submission({ comments: [] })),
      jsonResponse(201, newComment),
      jsonResponse(200, submission({ comments_count: 1, comments: [newComment] })),
    )
    renderDetail()

    const textarea = await screen.findByRole('textbox', { name: 'Comentari nou' })
    fireEvent.change(textarea, { target: { value: '  Molt bon article ' } })
    fireEvent.click(screen.getByRole('button', { name: 'afegeix un comentari' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
    expect(await screen.findByText('Molt bon article', { selector: '.comment__body' })).toBeTruthy()
    const [url, init] = callOf(fetchMock, 1)
    expect(url).toMatch(/\/submissions\/1\/comments$/)
    expect(init.method).toBe('POST')
    expect(init.headers['X-API-KEY']).toBe('key-alice')
    expect(JSON.parse(init.body)).toEqual({ body: 'Molt bon article' })
    expect(callOf(fetchMock, 2)[0]).toMatch(/\/submissions\/1$/) // the tree is loaded again
    expect(textarea.value).toBe('')
  })

  it('replies to a comment from a form under it', async () => {
    const reply = { ...newComment, id: 21, body: 'Hi estic d’acord' }
    const fetchMock = mockFetch(
      jsonResponse(200, submission({ comments: [bobComment] })),
      jsonResponse(201, reply),
      jsonResponse(200, submission({ comments: [{ ...bobComment, replies: [reply] }] })),
    )
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'respon' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Resposta a bob' }), { target: { value: 'Hi estic d’acord' } })
    const form = screen.getByRole('textbox', { name: 'Resposta a bob' }).closest('form')
    fireEvent.submit(form)

    expect(await screen.findByText('Hi estic d’acord', { selector: '.comment__body' })).toBeTruthy()
    const [url, init] = callOf(fetchMock, 1)
    expect(url).toMatch(/\/comments\/10\/replies$/)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ body: 'Hi estic d’acord' })
    expect(screen.queryByRole('textbox', { name: 'Resposta a bob' })).toBeNull() // the form is closed
  })

  it('can reply to a nested reply', async () => {
    const nested = { id: 11, body: 'nested reply', user: { id: 4, username: 'carol' }, created_at: '2026-12-01T12:00:00Z', replies: [] }
    const fetchMock = mockFetch(
      jsonResponse(200, submission({ comments: [{ ...bobComment, replies: [nested] }] })),
      jsonResponse(201, { ...newComment, id: 22 }),
      jsonResponse(200, submission({ comments: [{ ...bobComment, replies: [nested] }] })),
    )
    renderDetail()

    await screen.findByText('nested reply')
    fireEvent.click(screen.getAllByRole('button', { name: 'respon' })[1])
    fireEvent.change(screen.getByRole('textbox', { name: 'Resposta a carol' }), { target: { value: 'Jo també' } })
    fireEvent.submit(screen.getByRole('textbox', { name: 'Resposta a carol' }).closest('form'))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
    expect(callOf(fetchMock, 1)[0]).toMatch(/\/comments\/11\/replies$/)
  })

  it('closes the reply form with cancel·la without sending anything', async () => {
    const fetchMock = mockFetch(jsonResponse(200, submission({ comments: [bobComment] })))
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'respon' }))
    fireEvent.click(screen.getByRole('button', { name: 'cancel·la' }))

    expect(screen.queryByRole('textbox', { name: 'Resposta a bob' })).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the reply form open with the error when the API fails', async () => {
    mockFetch(
      jsonResponse(200, submission({ comments: [bobComment] })),
      jsonResponse(404, { error: 'not_found', message: 'Comment with id=10 not found' }),
    )
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'respon' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Resposta a bob' }), { target: { value: 'Hola' } })
    fireEvent.submit(screen.getByRole('textbox', { name: 'Resposta a bob' }).closest('form'))

    expect((await screen.findByRole('alert')).textContent).toContain('Comment with id=10 not found')
    expect(screen.getByRole('textbox', { name: 'Resposta a bob' }).value).toBe('Hola')
  })
})

describe('Amagar i mostrar al detall (FE-18)', () => {
  it('shows no button and makes one request when the api-key is not a known user', async () => {
    setActiveApiKey('test-key')
    const fetchMock = mockFetch(jsonResponse(200, submission({ id: 1 })))

    renderDetail()

    expect(await screen.findByRole('heading', { name: /a thing/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /amaga|mostra/ })).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('shows "mostra" when the submission is in the active user\'s hidden listing', async () => {
    setActiveApiKey(USERS[0].apiKey)
    mockFetchByUrl((url) =>
      url.includes('/users/')
        ? jsonResponse(200, [submission({ id: 1 })])
        : jsonResponse(200, submission({ id: 1 })),
    )

    renderDetail()

    expect(await screen.findByRole('button', { name: 'mostra' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'amaga' })).toBeNull()
  })

  it('shows "amaga" when the submission is not in the hidden listing', async () => {
    setActiveApiKey(USERS[0].apiKey)
    const fetchMock = mockFetchByUrl((url) =>
      url.includes('/users/')
        ? jsonResponse(200, [submission({ id: 99 })]) // another submission is hidden, not this one
        : jsonResponse(200, submission({ id: 1 })),
    )

    renderDetail()

    expect(await screen.findByRole('button', { name: 'amaga' })).toBeTruthy()
    expect(fetchMock.mock.calls.map((call) => call[0]).some((u) => u.endsWith(`/users/${USERS[0].userId}/hidden`))).toBe(true)
  })
})

describe('Preferits al detall (FE-17)', () => {
  const [FIRST] = USERS
  const bob = { id: 10, body: 'parent comment', user: { id: 3, username: 'bob' }, created_at: '2026-12-01T11:00:00Z' }
  const nested = { id: 11, body: 'nested reply', user: { id: 4, username: 'carol' }, created_at: '2026-12-01T12:00:00Z', replies: [] }

  /** Answers the detail page by URL: favorites, hidden listing, or the submission with its comments. */
  function mockDetail({ submissionFavs = [], commentFavs = [], comments = [] } = {}) {
    return mockFetchByUrl((url) => {
      if (url.includes('/favorites/submissions')) return jsonResponse(200, submissionFavs)
      if (url.includes('/favorites/comments')) return jsonResponse(200, commentFavs)
      if (url.includes('/hidden')) return jsonResponse(200, [])
      return jsonResponse(200, submission({ comments }))
    })
  }

  it('shows "afegeix a preferits" for the submission when it is not a favorite', async () => {
    setActiveApiKey(FIRST.apiKey)
    mockDetail()

    renderDetail()

    expect(await screen.findByRole('button', { name: 'afegeix a preferits' })).toBeTruthy()
  })

  it('shows "treu de preferits" for the submission when it is a favorite', async () => {
    setActiveApiKey(FIRST.apiKey)
    mockDetail({ submissionFavs: [submission({ id: 1 })] })

    renderDetail()

    expect(await screen.findByRole('button', { name: 'treu de preferits' })).toBeTruthy()
  })

  it('shows "amaga" and the favorite button side by side in the header', async () => {
    setActiveApiKey(FIRST.apiKey)
    mockDetail()

    renderDetail()

    await screen.findByRole('button', { name: 'amaga' })
    const meta = document.querySelector('.submission-detail__meta').textContent
    expect(meta).toContain('amaga')
    expect(meta).toContain('afegeix a preferits')
  })

  it('shows the favorite state of each comment, nested replies included', async () => {
    setActiveApiKey(FIRST.apiKey)
    mockDetail({ commentFavs: [{ id: 11 }], comments: [{ ...bob, replies: [nested] }] })

    renderDetail()

    await screen.findByText('nested reply')
    expect(screen.getByText('nested reply').closest('li').textContent).toContain('treu de preferits')
    // the submission and the parent comment are not favorites
    expect(screen.getAllByRole('button', { name: 'afegeix a preferits' })).toHaveLength(2)
  })

  it('marking a comment sends POST to its favorites and its button changes', async () => {
    setActiveApiKey(FIRST.apiKey)
    const fetchMock = mockFetchByUrl((url) => {
      if (url.includes('/favorites/submissions')) return jsonResponse(200, [])
      if (url.includes('/favorites/comments')) return jsonResponse(200, [])
      if (url.includes('/hidden')) return jsonResponse(200, [])
      if (url.endsWith('/comments/10/favorites')) return jsonResponse(201, { favorited: true })
      return jsonResponse(200, submission({ comments: [bob] }))
    })

    renderDetail()
    await screen.findByText('parent comment')
    const commentButton = screen.getAllByRole('button', { name: 'afegeix a preferits' })[1] // the submission's comes first

    fireEvent.click(commentButton)

    expect(await screen.findByRole('button', { name: 'treu de preferits' })).toBeTruthy()
    const post = fetchMock.mock.calls.find((call) => call[1]?.method === 'POST')
    expect(post[0]).toMatch(/\/comments\/10\/favorites$/)
    expect(post[1].headers['X-API-KEY']).toBe(FIRST.apiKey)
  })
})
