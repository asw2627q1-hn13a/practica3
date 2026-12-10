import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, vi } from 'vitest'
import App from '@/App.jsx'
import Layout from '@/components/Layout.jsx'
import { DEFAULT_USER, USERS } from '@/config/users.js'
import { jsonResponse, mockFetch, mockFetchByUrl } from '../helpers.js'

/** Renders the whole application at the given URL. */
function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
      <CurrentUrl />
    </MemoryRouter>,
  )
}

/** Prints the current URL so the tests can check where a link or form went. */
function CurrentUrl() {
  const { pathname, search } = useLocation()
  return <output data-testid="url">{pathname + search}</output>
}

// The listing routes (/, /newest, /ask) render the real submissions page (FE-06),
// which fetches its list: answer with an empty one.
beforeEach(() => {
  mockFetchByUrl((url) => {
    const userPath = new URL(url).pathname.match(/\/users\/(\d+)$/)
    if (userPath) {
      const userId = Number(userPath[1])
      return jsonResponse(200, {
        id: userId,
        username: userId === DEFAULT_USER.userId ? 'active-handle' : `user-${userId}`,
      })
    }
    return jsonResponse(200, [])
  })
})

const nav = () => screen.getByRole('navigation', { name: 'Principal' })
const currentUrl = () => screen.getByTestId('url').textContent

describe('Layout (FE-04)', () => {
  it('links the active username to their profile and keeps the selector separate', async () => {
    renderAt('/')

    const profileLink = await screen.findByRole('link', { name: 'active-handle' })
    expect(profileLink.getAttribute('href')).toBe(`/users/${DEFAULT_USER.userId}`)
    expect(screen.getByRole('combobox', { name: 'Usuari' })).toBeTruthy()
    expect(profileLink.closest('.hn-header__user')).toBeTruthy()
  })

  it('updates the profile link when the active user changes', async () => {
    renderAt('/')
    await screen.findByRole('link', { name: 'active-handle' })

    const otherUser = USERS[1]
    fireEvent.change(screen.getByRole('combobox', { name: 'Usuari' }), {
      target: { value: otherUser.id },
    })

    const profileLink = await screen.findByRole('link', { name: `user-${otherUser.userId}` })
    expect(profileLink.getAttribute('href')).toBe(`/users/${otherUser.userId}`)
  })

  it('shows the top bar with the HN navigation links in order', () => {
    renderAt('/')

    expect(screen.getByRole('link', { name: 'Hacker News' }).getAttribute('href')).toBe('/')
    expect(screen.getByRole('link', { name: 'Inici de Hacker News' }).getAttribute('href')).toBe('/')
    const links = within(nav()).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['nous', 'fils', 'comentaris', 'pregunta', 'envia'])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/newest',
      '/threads',
      '/comments',
      '/ask',
      '/submit',
    ])
  })

  it('marks the link of the current page', () => {
    renderAt('/ask')

    expect(within(nav()).getByRole('link', { name: 'pregunta' }).getAttribute('aria-current')).toBe('page')
    expect(within(nav()).getByRole('link', { name: 'nous' }).getAttribute('aria-current')).toBeNull()
  })

  it('opens the page of a link without reloading', async () => {
    renderAt('/')

    fireEvent.click(within(nav()).getByRole('link', { name: 'comentaris' }))

    expect(currentUrl()).toBe('/comments')
    expect(await screen.findByRole('heading', { name: 'comentaris recents' })).toBeTruthy()
    expect(await screen.findByText('Encara no hi ha cap comentari.')).toBeTruthy()
    expect(within(nav()).getByRole('link', { name: 'comentaris' }).getAttribute('aria-current')).toBe('page')
  })

  it('every route of the top bar has a page', () => {
    for (const url of ['/', '/news', '/newest', '/ask', '/comments', '/threads', '/submit', '/search']) {
      const { unmount } = renderAt(url)
      expect(screen.queryByRole('heading', { name: 'Pàgina no trobada' })).toBeNull()
      unmount()
    }
  })

  it('has a page for the detail routes', async () => {
    // /submissions/:id renders the real detail page (FE-08), which fetches the
    // submission: answer with one and check its title is shown.
    mockFetch(
      jsonResponse(200, {
        id: 7,
        title: 'A submission',
        url: null,
        domain: null,
        submission_type: 'text',
        text: 'body',
        points: 1,
        comments_count: 0,
        user: { id: 2, username: 'alice' },
        created_at: '2026-12-01T10:00:00Z',
        comments: [],
      }),
    )
    renderAt('/submissions/7')
    expect(await screen.findByRole('heading', { name: 'A submission' })).toBeTruthy()
  })

  it('shows a not found page, with the top bar, for unknown URLs', () => {
    renderAt('/does-not-exist')

    expect(screen.getByRole('heading', { name: 'Pàgina no trobada' })).toBeTruthy()
    expect(nav()).toBeTruthy()
  })
})

describe('Search box', () => {
  const searchBox = () => screen.getByRole('searchbox', { name: 'Cerca submissions' })

  it('opens the search page with the query', () => {
    // React 19 builds a FormData of the form when a submit starts a navigation,
    // and jsdom refuses to build it here (browsers are fine). The search box does
    // not use it, so a stub is enough (restored after the test: unstubGlobals).
    vi.stubGlobal('FormData', class {})
    renderAt('/')

    fireEvent.change(searchBox(), { target: { value: '  rails & react ' } })
    fireEvent.submit(searchBox())

    expect(currentUrl()).toBe('/search?q=rails+%26+react')
    expect(screen.getByRole('heading', { name: 'cerca' })).toBeTruthy()
    expect(searchBox().value).toBe('rails & react')
  })

  it('shows the query of the URL on the search page only', () => {
    const { unmount } = renderAt('/search?q=hello')
    expect(searchBox().value).toBe('hello')
    unmount()

    renderAt('/newest?q=hello')
    expect(searchBox().value).toBe('')
  })
})

describe('Errors inside a page', () => {
  function Broken() {
    throw new Error('Boom')
  }

  it('keep the top bar visible', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <MemoryRouter initialEntries={['/broken']}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="broken" element={<Broken />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert').textContent).toContain('Boom')
    expect(nav()).toBeTruthy()
  })
})

describe('User area', () => {
  it('is shown on the top bar when given (FE-03)', () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout userArea={<span>alice</span>} />}>
            <Route index element={null} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(within(screen.getByRole('banner')).getByText('alice')).toBeTruthy()
  })
})
