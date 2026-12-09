import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CommentPage from '@/pages/CommentPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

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

/** Renders the comment page at /comments/:id (the id is read from the URL). */
function renderComment(url) {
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
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the comment of the URL and links back to its submission', async () => {
    const fetchMock = mockFetch(jsonResponse(200, comment()))

    renderComment('/comments/21')

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'alice' }).getAttribute('href')).toBe('/users/2')
    const backLink = screen.getByRole('link', { name: 'The submission' })
    expect(backLink.getAttribute('href')).toBe('/submissions/7')

    const [u] = callOf(fetchMock, 0)
    expect(u).toContain('/comments/21')
  })

  it('renders the subtree of replies recursively', async () => {
    mockFetch(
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
    )

    renderComment('/comments/21')

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByText('a reply')).toBeTruthy()
    expect(screen.getByText('a nested reply')).toBeTruthy()
    expect(screen.getByText('carol')).toBeTruthy()
  })

  it('shows an error with a retry button that refetches', async () => {
    const fetchMock = mockFetch(
      jsonResponse(404, { error: { code: 'not_found', message: 'Comment with id=21 not found' } }),
      jsonResponse(200, comment({ body: 'recovered' })),
    )

    renderComment('/comments/21')

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)

    expect(await screen.findByText('recovered')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
