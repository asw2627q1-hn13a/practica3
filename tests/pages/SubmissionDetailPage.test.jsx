import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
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
