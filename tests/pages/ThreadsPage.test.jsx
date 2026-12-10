import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import ThreadsPage from '@/pages/ThreadsPage.jsx'
import { USERS } from '@/config/users.js'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

const [firstUser, secondUser] = USERS

const thread = {
  id: 30,
  body: 'Comentari de l’usuari',
  user: { id: firstUser.userId, username: 'alice' },
  submission: { id: 10, title: 'Surt Rails 8' },
  parent_id: null,
  created_at: '2026-12-02T11:00:00Z',
  replies: [
    {
      id: 31,
      body: 'Resposta rebuda',
      user: { id: 2, username: 'bob' },
      parent_id: 30,
      created_at: '2026-12-02T12:00:00Z',
      replies: [],
    },
  ],
}

beforeEach(() => {
  localStorage.clear()
  setActiveApiKey(firstUser.apiKey)
})

const renderPage = (page = <ThreadsPage />) =>
  render(<MemoryRouter initialEntries={['/threads']}>{page}</MemoryRouter>)

describe('ThreadsPage (FE-15)', () => {
  it('loads the active user threads, replies and context links', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [thread]))

    renderPage()

    const rootBody = await screen.findByText('Comentari de l’usuari')
    expect(screen.getByRole('heading', { name: 'threads' })).toBeTruthy()
    expect(screen.getByText('Resposta rebuda')).toBeTruthy()

    const threadItem = rootBody.closest('.thread-list__item')
    const item = within(threadItem)
    expect(item.getByRole('link', { name: 'Surt Rails 8' }).getAttribute('href')).toBe('/submissions/10')
    expect(item.getByRole('link', { name: 'alice' }).getAttribute('href')).toBe(
      `/users/${firstUser.userId}`,
    )
    expect(item.getByRole('link', { name: 'bob' }).getAttribute('href')).toBe('/users/2')
    expect(item.queryByRole('link', { name: 'pare' })).toBeNull()
    expect(threadItem.querySelector('a[href="/comments/30"]')).toBeTruthy()
    expect(threadItem.querySelector('a[href="/comments/31"]')).toBeTruthy()

    const [url, init] = callOf(fetchMock)
    expect(new URL(url).pathname).toBe(`/api/v1/users/${firstUser.userId}/threads`)
    expect(init.headers['X-API-KEY']).toBe(firstUser.apiKey)
  })

  it('links a reply thread to its parent comment', async () => {
    mockFetch(jsonResponse(200, [{ ...thread, parent_id: 20 }]))

    renderPage()

    const body = await screen.findByText('Comentari de l’usuari')
    expect(
      within(body.closest('.thread-list__item'))
        .getByRole('link', { name: 'pare' })
        .getAttribute('href'),
    ).toBe('/comments/20')
  })

  it('asks to choose a user without making an API request when the active user is unknown', () => {
    setActiveApiKey('not-a-hardcoded-key')
    const fetchMock = mockFetch(jsonResponse(200, []))

    renderPage()

    expect(screen.getByText('Tria un usuari per veure aquest llistat.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not show reply, edit or delete buttons', async () => {
    mockFetch(jsonResponse(200, [thread]))

    renderPage()

    await screen.findByText('Comentari de l’usuari')
    expect(screen.queryByRole('button', { name: 'respon' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'edita' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'esborra' })).toBeNull()
  })

  it('shows a loading state while the thread list is loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))

    renderPage()

    expect(screen.getByRole('status').textContent).toBe('Carregant…')
  })

  it('shows an empty state when the user has no threads', async () => {
    mockFetch(jsonResponse(200, []))

    renderPage()

    expect(await screen.findByText('Encara no has fet cap comentari.')).toBeTruthy()
  })

  it('shows API errors and can retry', async () => {
    mockFetch(
      jsonResponse(500, { message: 'No s’han pogut carregar els fils.' }),
      jsonResponse(200, [thread]),
    )

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('No s’han pogut carregar els fils.')
    fireEvent.click(within(alert).getByRole('button', { name: 'Torna-ho a provar' }))

    expect(await screen.findByText('Comentari de l’usuari')).toBeTruthy()
  })

  it('reloads threads when the active user changes', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, [thread]),
      jsonResponse(200, [{ ...thread, id: 40, body: 'Fil del segon usuari' }]),
    )
    renderPage()
    await screen.findByText('Comentari de l’usuari')

    act(() => setActiveApiKey(secondUser.apiKey))

    expect(await screen.findByText('Fil del segon usuari')).toBeTruthy()
    expect(screen.queryByText('Comentari de l’usuari')).toBeNull()
    const [url, init] = callOf(fetchMock, 1)
    expect(new URL(url).pathname).toBe(`/api/v1/users/${secondUser.userId}/threads`)
    expect(init.headers['X-API-KEY']).toBe(secondUser.apiKey)
  })

  it('mounts at /threads in the application', async () => {
    mockFetch(jsonResponse(200, [thread]))

    render(
      <MemoryRouter initialEntries={['/threads']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'threads' })).toBeTruthy()
  })
})
