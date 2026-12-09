import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SearchPage from '@/pages/SearchPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

function submission(overrides = {}) {
  return {
    id: 1,
    title: 'Ruby on Rails',
    url: 'https://rubyonrails.org',
    domain: 'rubyonrails.org',
    submission_type: 'url',
    points: 10,
    comments_count: 3,
    user: { username: 'dhh' },
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  }
}

/** Renders the search page at the given URL (it reads `q` from the query string). */
function renderSearch(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/search" element={<SearchPage />} />
        <Route path="/submissions/:id" element={<p>detail</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SearchPage (FE-07)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('searches by the query of the URL and lists the matches', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [submission(), submission({ id: 2, title: 'Rails guides' })]))

    renderSearch('/search?q=rails')

    expect(await screen.findByRole('link', { name: 'Ruby on Rails' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Rails guides' })).toBeTruthy()

    const [url] = callOf(fetchMock, 0)
    expect(url).toContain('/submissions?')
    expect(url).toContain('q=rails')
  })

  it('shows a message when nothing matches', async () => {
    mockFetch(jsonResponse(200, []))

    renderSearch('/search?q=nope')

    expect(await screen.findByText(/no s'ha trobat cap submission/i)).toBeTruthy()
  })

  it('does not search and invites to type when there is no query', () => {
    const fetchMock = mockFetch(jsonResponse(200, []))

    renderSearch('/search')

    expect(screen.getByText(/escriu un terme/i)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows an error with a retry button that searches again', async () => {
    const fetchMock = mockFetch(
      jsonResponse(500, { error: { code: 'server_error', message: 'Boom' } }),
      jsonResponse(200, [submission({ title: 'recovered' })]),
    )

    renderSearch('/search?q=rails')

    const retry = await screen.findByRole('button', { name: 'Torna-ho a provar' })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)

    expect(await screen.findByRole('link', { name: 'recovered' })).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
