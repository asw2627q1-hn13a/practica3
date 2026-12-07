import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import SubmissionDetailPage from '@/features/submission-detail/SubmissionDetailPage.jsx'
import { jsonResponse, mockFetch } from '../../helpers.js'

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
    user: { username: 'alice' },
    created_at: '2026-12-01T10:00:00Z',
    comments: [],
    ...overrides,
  }
}

describe('SubmissionDetailPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the submission and its comments', async () => {
    setActiveApiKey('k')
    mockFetch(
      jsonResponse(
        200,
        submission({
          comments: [
            { id: 10, body: 'first comment', user: { username: 'bob' }, created_at: '2026-12-01T11:00:00Z', replies: [] },
          ],
        }),
      ),
    )

    render(<SubmissionDetailPage id={1} />)

    expect(await screen.findByRole('heading', { name: /a thing/i })).toBeTruthy()
    expect(screen.getByText('first comment')).toBeTruthy()
    expect(screen.getByText('bob')).toBeTruthy()
  })

  it('renders nested replies recursively', async () => {
    setActiveApiKey('k')
    mockFetch(
      jsonResponse(
        200,
        submission({
          comments_count: 2,
          comments: [
            {
              id: 10,
              body: 'parent comment',
              user: { username: 'bob' },
              created_at: '2026-12-01T11:00:00Z',
              replies: [
                { id: 11, body: 'nested reply', user: { username: 'carol' }, created_at: '2026-12-01T12:00:00Z', replies: [] },
              ],
            },
          ],
        }),
      ),
    )

    render(<SubmissionDetailPage id={1} />)

    expect(await screen.findByText('parent comment')).toBeTruthy()
    expect(screen.getByText('nested reply')).toBeTruthy()
    expect(screen.getByText('carol')).toBeTruthy()
  })

  it('shows an empty state when there are no comments', async () => {
    setActiveApiKey('k')
    mockFetch(jsonResponse(200, submission({ comments_count: 0, comments: [] })))

    render(<SubmissionDetailPage id={1} />)

    expect(await screen.findByText(/encara no hi ha comentaris/i)).toBeTruthy()
  })

  it('shows an error with a retry button that refetches', async () => {
    setActiveApiKey('k')
    const fetchMock = mockFetch(
      jsonResponse(500, { error: { code: 'server_error', message: 'Boom' } }),
      jsonResponse(200, submission({ title: 'recovered' })),
    )

    render(<SubmissionDetailPage id={1} />)

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)

    await waitFor(() => expect(screen.getByRole('heading', { name: /recovered/i })).toBeTruthy())
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
