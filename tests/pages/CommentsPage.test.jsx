import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import CommentsPage from '@/pages/CommentsPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

const comment = {
  id: 30,
  body: 'Bona versió',
  user: { id: 2, username: 'alice' },
  submission: { id: 10, title: 'Surt Rails 8' },
  parent_id: null,
  created_at: '2026-12-02T11:00:00Z',
}

beforeEach(() => setActiveApiKey('test-key'))

const renderPage = (page = <CommentsPage />) =>
  render(<MemoryRouter initialEntries={['/comments']}>{page}</MemoryRouter>)

describe('CommentsPage (FE-14)', () => {
  it('loads the latest comments from the API and links each one to its context', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [comment]))

    renderPage()

    const body = await screen.findByText('Bona versió')
    const item = within(body.closest('li'))
    expect(screen.getByRole('heading', { name: 'comentaris recents' })).toBeTruthy()
    expect(item.getByRole('link', { name: 'alice' }).getAttribute('href')).toBe('/users/2')
    expect(item.getByRole('link', { name: 'Surt Rails 8' }).getAttribute('href')).toBe('/submissions/10')
    expect(item.getByRole('link', { name: 'pare' }).getAttribute('href')).toBe('/submissions/10')
    expect(item.getByText((_, element) => element?.tagName === 'TIME').closest('a').getAttribute('href')).toBe(
      '/comments/30',
    )
    expect(new URL(callOf(fetchMock, 0)[0]).pathname).toBe('/api/v1/comments')
  })

  it('links a reply to its parent comment', async () => {
    mockFetch(jsonResponse(200, [{ ...comment, id: 31, parent_id: 29 }]))

    renderPage()

    const body = await screen.findByText('Bona versió')
    expect(within(body.closest('li')).getByRole('link', { name: 'pare' }).getAttribute('href')).toBe(
      '/comments/29',
    )
  })

  it('omits the parent link when a direct comment has no submission', async () => {
    mockFetch(jsonResponse(200, [{ ...comment, submission: null }]))

    renderPage()

    const body = await screen.findByText('Bona versió')
    expect(within(body.closest('li')).queryByRole('link', { name: 'pare' })).toBeNull()
  })

  it('shows the loading status while the request is pending', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))

    renderPage()

    expect(screen.getByRole('status').textContent).toBe('Carregant…')
  })

  it('renders comments in the order returned by the API (newest first)', async () => {
    mockFetch(
      jsonResponse(200, [
        { ...comment, id: 31, body: 'Comentari recent' },
        { ...comment, id: 29, body: 'Comentari antic' },
      ]),
    )

    renderPage()

    await screen.findByText('Comentari recent')
    const bodies = screen
      .getAllByRole('listitem')
      .map((item) => item.querySelector('.comment-item__body').textContent)
    expect(bodies).toEqual(['Comentari recent', 'Comentari antic'])
  })

  it('shows an empty state when there are no recent comments', async () => {
    mockFetch(jsonResponse(200, []))

    renderPage()

    expect(await screen.findByText('Encara no hi ha cap comentari.')).toBeTruthy()
  })

  it('shows API errors and can retry the request', async () => {
    mockFetch(
      jsonResponse(500, { message: 'No s’han pogut carregar els comentaris.' }),
      jsonResponse(200, [comment]),
    )

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('No s’han pogut carregar els comentaris.')
    fireEvent.click(within(alert).getByRole('button', { name: 'Torna-ho a provar' }))
    expect(await screen.findByText('Bona versió')).toBeTruthy()
  })

  it('is mounted at /comments in the application', async () => {
    mockFetch(jsonResponse(200, [comment]))

    render(
      <MemoryRouter initialEntries={['/comments']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'comentaris recents' })).toBeTruthy()
  })
})
