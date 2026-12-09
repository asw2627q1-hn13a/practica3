import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import SubmissionDetailPage from '@/pages/SubmissionDetailPage.jsx'
import { jsonResponse, mockFetch } from '../helpers.js'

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
