import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import ProfilePage from '@/features/profile/ProfilePage.jsx'
import { jsonResponse } from '../../helpers.js'

const alice = {
  id: 2,
  username: 'alice',
  about: 'I like Rails',
  karma: 12,
  avatar_url: 'https://api.test/avatar.png',
  banner_url: 'https://api.test/banner.png',
  created_at: '2026-10-01T09:00:00Z',
}

const submission = {
  id: 10,
  title: 'Rails 8 is out',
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
  body: 'Nice release',
  points: 1,
  user: { id: 2, username: 'alice' },
  submission: { id: 10, title: 'Rails 8 is out' },
  submission_id: 10,
  parent_id: null,
  created_at: '2026-12-02T11:00:00Z',
}

/**
 * Fake API: answers each path ("/users/2", "/users/2/comments"...) with the
 * given [status, body]. Unknown paths are 404. Returns the mock.
 */
function fakeApi(routes) {
  const fetchMock = vi.fn(async (url) => {
    const path = new URL(url).pathname.replace(/^\/api\/v1/, '')
    const [status, body] = routes[path] ?? [404, { error: 'not_found', message: 'Not found' }]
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

const tabs = () => screen.getByRole('navigation', { name: 'Activity' })
const field = (label) => screen.getByText(label).nextElementSibling.textContent

beforeEach(() => setActiveApiKey('key-bob'))

describe('ProfilePage (FE-19)', () => {
  it('shows the profile: banner, avatar, user, created, karma and about', async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    expect(await screen.findByRole('heading', { name: 'alice' })).toBeTruthy()
    expect(screen.getByRole('img', { name: "alice's banner" }).getAttribute('src')).toBe(alice.banner_url)
    expect(screen.getByRole('img', { name: "alice's avatar" }).getAttribute('src')).toBe(alice.avatar_url)
    expect(field('user:')).toBe('alice')
    expect(field('created:')).toBe('2026-10-01')
    expect(field('karma:')).toBe('12')
    expect(field('about:')).toBe('I like Rails')
  })

  it("does not show the private links on someone else's profile", async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    await screen.findByRole('heading', { name: 'alice' })
    expect(screen.queryByText('email:')).toBeNull()
    expect(screen.queryByRole('link', { name: 'edit profile' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'hidden' })).toBeNull()
  })

  it('shows the email and the private links on your own profile', async () => {
    // The API only sends the email to the user themself.
    fakeApi({ '/users/2': [200, { ...alice, email: 'alice@example.com' }], '/users/2/submissions': [200, []] })
    renderProfile()

    await screen.findByRole('heading', { name: 'alice' })
    expect(field('email:')).toBe('alice@example.com')
    expect(screen.getByRole('link', { name: 'edit profile' }).getAttribute('href')).toBe('/users/2/edit')
    expect(screen.getByRole('link', { name: 'hidden' }).getAttribute('href')).toBe('/hidden')
    expect(screen.getByRole('link', { name: 'upvoted' }).getAttribute('href')).toBe('/upvoted')
  })

  it('lists the submissions of the user by default', async () => {
    const fetchMock = fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, [submission]] })
    renderProfile()

    const title = await screen.findByRole('link', { name: 'Rails 8 is out' })
    expect(title.getAttribute('href')).toBe('https://rubyonrails.org')
    expect(screen.getByText('(rubyonrails.org)')).toBeTruthy()
    expect(screen.getByRole('link', { name: '1 comment' }).getAttribute('href')).toBe('/submissions/10')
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
    await screen.findByRole('link', { name: 'Rails 8 is out' })

    fireEvent.click(within(tabs()).getByRole('link', { name: 'comments' }))

    expect(await screen.findByText('Nice release')).toBeTruthy()
    expect(screen.getByTestId('url').textContent).toBe('/users/2?activity=comments')
    expect(screen.getByRole('link', { name: '2026-12-02' }).getAttribute('href')).toBe('/comments/30')
    expect(screen.getByRole('link', { name: 'Rails 8 is out' }).getAttribute('href')).toBe('/submissions/10')
    expect(requestedPaths(fetchMock)).toContain('/users/2/comments')
  })

  it.each([
    ['favorite-submissions', '/users/2/favorites/submissions', 'No favorite submissions yet.'],
    ['favorite-comments', '/users/2/favorites/comments', 'No favorite comments yet.'],
  ])('opens the %s tab from the URL', async (tab, path, emptyText) => {
    const fetchMock = fakeApi({ '/users/2': [200, alice], [path]: [200, []] })
    renderProfile(`/users/2?activity=${tab}`)

    expect(await screen.findByText(emptyText)).toBeTruthy()
    expect(requestedPaths(fetchMock)).toEqual(['/users/2', path])
  })

  it('says when the user has no submissions', async () => {
    fakeApi({ '/users/2': [200, alice], '/users/2/submissions': [200, []] })
    renderProfile()

    expect(await screen.findByText('No submissions yet.')).toBeTruthy()
  })

  it('says when the user does not exist (404)', async () => {
    fakeApi({})
    renderProfile('/users/999')

    expect(await screen.findByText('No such user.')).toBeTruthy()
  })

  it('shows other errors with a retry button', async () => {
    const fetchMock = fakeApi({ '/users/2': [500, { error: 'internal_server_error', message: 'Boom' }] })
    renderProfile()

    expect((await screen.findByRole('alert')).textContent).toContain('Boom')

    fetchMock.mockImplementation(async (url) =>
      new URL(url).pathname.endsWith('/users/2') ? jsonResponse(200, alice) : jsonResponse(200, []),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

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
