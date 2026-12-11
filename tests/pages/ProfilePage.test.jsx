import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import ProfilePage from '@/pages/ProfilePage.jsx'
import { jsonResponse } from '../helpers.js'

const alice = {
  id: 2,
  username: 'alice',
  about: 'M’agrada Rails',
  karma: 12,
  avatar_url: 'https://api.test/avatar.png',
  banner_url: 'https://api.test/banner.png',
  created_at: '2026-10-01T09:00:00Z',
}
const ownAlice = { ...alice, email: 'alice@example.com' } // the API only sends the email to the user themself

const submission = {
  id: 10,
  title: 'Surt Rails 8',
  url: 'https://rubyonrails.org',
  domain: 'rubyonrails.org',
  submission_type: 'url',
  points: 3,
  comments_count: 1,
  user: { id: 2, username: 'alice' },
  created_at: '2026-12-01T10:00:00Z',
}

const comment = {
  id: 30,
  body: 'Bona versió',
  points: 1,
  user: { id: 2, username: 'alice' },
  submission: { id: 10, title: 'Surt Rails 8' },
  submission_id: 10,
  parent_id: null,
  created_at: '2026-12-02T11:00:00Z',
}

/**
 * Fake API: answers each path ("/users/2", "/users/2/comments"...) with the
 * given [status, body], or with what `routes(apiKey)` returns for the api-key
 * of the request. Unknown paths are 404. Returns the mock.
 */
function fakeApi(routes) {
  const fetchMock = vi.fn(async (url, init) => {
    const path = new URL(url).pathname.replace(/^\/api\/v1/, '')
    const table = typeof routes === 'function' ? routes(init.headers['X-API-KEY']) : routes
    const [status, body] = table[path] ?? [404, { error: 'not_found', message: 'Not found' }]
    return jsonResponse(status, body)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const requestedPaths = (fetchMock) => fetchMock.mock.calls.map(([url]) => new URL(url).pathname.replace(/^\/api\/v1/, ''))

function renderProfile(url = '/users/2') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/users/:id" element={<ProfilePage />} />
      </Routes>
      <CurrentUrl />
    </MemoryRouter>,
  )
}

function CurrentUrl() {
  const { pathname, search } = useLocation()
  return <output data-testid="url">{pathname + search}</output>
}

const tabs = () => screen.getByRole('navigation', { name: 'Activitat' })
const field = (label) => screen.getByText(label).nextElementSibling.textContent

beforeEach(() => setActiveApiKey('key-bob'))

describe('ProfilePage (FE-19)', () => {
  it('shows the profile: banner, avatar, usuari, creat, karma and sobre mi', async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    expect(await screen.findByRole('heading', { name: 'alice' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'banner de alice' }).getAttribute('src')).toBe(alice.banner_url)
    expect(screen.getByRole('img', { name: 'avatar de alice' }).getAttribute('src')).toBe(alice.avatar_url)
    expect(field('usuari:')).toBe('alice')
    expect(field('creat:')).toBe('2026-10-01')
    expect(field('karma:')).toBe('12')
    expect(field('sobre mi:')).toBe('M’agrada Rails')
  })

  it("does not show the private links on someone else's profile", async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    await screen.findByRole('heading', { name: 'alice' })
    expect(screen.queryByText('correu:')).toBeNull()
    expect(screen.queryByRole('link', { name: 'edita el perfil' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'amagades' })).toBeNull()
  })

  it('shows the email and the private links on your own profile', async () => {
    fakeApi({ '/users/2': [200, ownAlice], '/users/2/submissions': [200, []] })
    renderProfile()

    await screen.findByRole('heading', { name: 'alice' })
    expect(field('correu:')).toBe('alice@example.com')
    expect(screen.getByRole('link', { name: 'edita el perfil' }).getAttribute('href')).toBe('/users/2/edit')
    expect(screen.getByRole('link', { name: 'amagades' }).getAttribute('href')).toBe('/hidden')
    expect(screen.getByRole('link', { name: 'votades' }).getAttribute('href')).toBe('/upvoted')
  })

  it('loads the profile again when another user is chosen', async () => {
    // alice's api-key sees her own profile (with email); bob's sees it without.
    fakeApi((apiKey) => ({
      '/users/2': [200, apiKey === 'key-alice' ? ownAlice : alice],
      '/users/2/submissions': [200, []],
    }))
    setActiveApiKey('key-alice')
    renderProfile()
    expect(await screen.findByRole('link', { name: 'edita el perfil' })).toBeTruthy()

    act(() => setActiveApiKey('key-bob'))

    await screen.findByRole('heading', { name: 'alice' })
    expect(screen.queryByRole('link', { name: 'edita el perfil' })).toBeNull()
    expect(screen.queryByText('correu:')).toBeNull()
  })

  it('lists the submissions of the user by default, like the listings', async () => {
    const fetchMock = fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, [submission]] })
    renderProfile()

    const title = await screen.findByRole('link', { name: 'Surt Rails 8' })
    expect(title.getAttribute('href')).toBe('https://rubyonrails.org')
    expect(screen.getByText('(rubyonrails.org)')).toBeTruthy()
    expect(screen.getByRole('link', { name: '1 comentari' }).getAttribute('href')).toBe('/submissions/10')
    expect(within(tabs()).getByRole('link', { name: 'submissions' }).getAttribute('aria-current')).toBe('page')
    expect(requestedPaths(fetchMock)).toEqual(['/users/2', '/users/2/submissions'])
  })

  it('changes the activity tab and keeps it in the URL', async () => {
    const fetchMock = fakeApi({
      '/users/2': [200, alice],
      '/users/2/submissions': [200, [submission]],
      '/users/2/comments': [200, [comment]],
    })
    renderProfile()
    await screen.findByRole('link', { name: 'Surt Rails 8' })

    fireEvent.click(within(tabs()).getByRole('link', { name: 'comentaris' }))

    const body = await screen.findByText('Bona versió')
    expect(screen.getByTestId('url').textContent).toBe('/users/2?activity=comments')
    const item = within(body.closest('li'))
    expect(item.getByRole('link', { name: 'Surt Rails 8' }).getAttribute('href')).toBe('/submissions/10')
    expect(item.getByRole('link', { name: 'pare' }).getAttribute('href')).toBe('/submissions/10')
    expect(item.getByText((_, element) => element?.tagName === 'TIME').closest('a').getAttribute('href')).toBe(
      '/comments/30',
    )
    expect(requestedPaths(fetchMock)).toContain('/users/2/comments')
  })

  it('links a favorite reply to its parent comment', async () => {
    fakeApi({
      '/users/2': [200, alice],
      '/users/2/favorites/comments': [
        200,
        [{ ...comment, id: 31, parent_id: 29 }],
      ],
    })
    renderProfile('/users/2?activity=favorite-comments')

    const body = await screen.findByText('Bona versió')
    expect(within(body.closest('li')).getByRole('link', { name: 'pare' }).getAttribute('href')).toBe(
      '/comments/29',
    )
  })

  it.each([
    ['favorite-submissions', '/users/2/favorites/submissions', 'Encara no té cap submission preferida.'],
    ['favorite-comments', '/users/2/favorites/comments', 'Encara no té cap comentari preferit.'],
  ])('opens the %s tab from the URL', async (tab, path, emptyText) => {
    const fetchMock = fakeApi({ '/users/2': [200, alice], [path]: [200, []] })
    renderProfile(`/users/2?activity=${tab}`)

    expect(await screen.findByText(emptyText)).toBeTruthy()
    expect(requestedPaths(fetchMock)).toEqual(['/users/2', path])
  })

  it('says when the user has no submissions', async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    expect(await screen.findByText('Encara no ha enviat cap submission.')).toBeTruthy()
  })

  it('says when the user does not exist (404)', async () => {
    fakeApi({})
    renderProfile('/users/999')

    expect(await screen.findByText('Aquest usuari no existeix.')).toBeTruthy()
  })

  it('shows other errors with a retry button', async () => {
    const fetchMock = fakeApi({ '/users/2': [500, { error: 'internal_server_error', message: 'Boom' }] })
    renderProfile()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Boom')

    fetchMock.mockImplementation(async (url) =>
      new URL(url).pathname.endsWith('/users/2') ? jsonResponse(200, alice) : jsonResponse(200, []),
    )
    fireEvent.click(within(alert).getByRole('button'))

    expect(await screen.findByRole('heading', { name: 'alice' })).toBeTruthy()
  })

  it('is the page of /users/:id in the app', async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    render(
      <MemoryRouter initialEntries={['/users/2']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'alice' })).toBeTruthy()
  })
})
