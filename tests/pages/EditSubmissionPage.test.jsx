import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import { USERS } from '@/config/users.js'
import SubmissionHeader from '@/components/SubmissionHeader.jsx'
import EditSubmissionPage from '@/pages/EditSubmissionPage.jsx'
import { jsonResponse } from '../helpers.js'

// The first hardcoded user owns the submission; the second one does not.
const [OWNER, OTHER] = USERS
const author = { id: OWNER.userId, username: 'alice' }
const submission = {
  id: 7,
  title: 'Surt Rails 8',
  url: 'https://rubyonrails.org',
  domain: 'rubyonrails.org',
  text: 'Molt bona versió',
  submission_type: 'url',
  points: 3,
  comments_count: 0,
  user: author,
  created_at: '2026-12-01T10:00:00Z',
  comments: [],
}

/**
 * Fake API that answers by method and path, as the back-end would, and
 * records every request. `overrides` replaces the answer of one
 * "METHOD /path" with [status, body].
 */
function fakeApi(overrides = {}) {
  const calls = []
  const fetchMock = vi.fn(async (url, init) => {
    const path = new URL(url).pathname.replace(/^\/api\/v1/, '')
    const method = init.method
    calls.push({ method, path, body: init.body ? JSON.parse(init.body) : undefined })

    const override = overrides[`${method} ${path}`]
    if (override) return jsonResponse(...override)
    if (method === 'GET' && path === '/submissions/7') return jsonResponse(200, submission)
    if (method === 'PUT' && path === '/submissions/7') return jsonResponse(200, { ...submission, ...JSON.parse(init.body) })
    if (method === 'DELETE' && path === '/submissions/7') return new Response(null, { status: 204 })
    return jsonResponse(404, { error: 'not_found', message: 'Not found' })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

function CurrentUrl() {
  const { pathname } = useLocation()
  return <output data-testid="url">{pathname}</output>
}

function renderAt(url, element) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/submissions/:id/edit" element={<EditSubmissionPage />} />
        <Route path="/submissions/:id" element={element ?? <p>pàgina de la submission</p>} />
        <Route path="*" element={<p>altra pàgina</p>} />
      </Routes>
      <CurrentUrl />
    </MemoryRouter>,
  )
}

const currentUrl = () => screen.getByTestId('url').textContent
const field = (name) => screen.getByRole('textbox', { name })

beforeEach(() => setActiveApiKey(OWNER.apiKey))

describe('EditSubmissionPage (FE-10)', () => {
  it('shows the form filled in with the submission for its author', async () => {
    fakeApi()
    renderAt('/submissions/7/edit')

    expect(await screen.findByRole('heading', { name: 'edita la submission' })).toBeTruthy()
    expect(field('títol').value).toBe('Surt Rails 8')
    expect(field('url').value).toBe('https://rubyonrails.org')
    expect(field('text').value).toBe('Molt bona versió')
  })

  it('saves the changes with PUT and goes back to the submission', async () => {
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'títol' }), { target: { value: '  Surt Rails 8.1 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    await screen.findByText('pàgina de la submission')
    expect(currentUrl()).toBe('/submissions/7')
    expect(calls.find((call) => call.method === 'PUT')).toEqual({
      method: 'PUT',
      path: '/submissions/7',
      body: { title: 'Surt Rails 8.1', url: 'https://rubyonrails.org', text: 'Molt bona versió' },
    })
  })

  it('turns it into an ask when the url is emptied', async () => {
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'url' }), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    await screen.findByText('pàgina de la submission')
    expect(calls.find((call) => call.method === 'PUT').body.url).toBeNull()
  })

  it('links to the other submission when the new url is already submitted (409)', async () => {
    fakeApi({
      'PUT /submissions/7': [
        409,
        { error: 'conflict', message: 'This URL has already been submitted', details: { existing_submission_id: 3 } },
      ],
    })
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'url' }), { target: { value: 'https://example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect((await screen.findByRole('alert')).textContent).toContain("Aquesta URL ja s'ha enviat.")
    expect(screen.getByRole('link', { name: 'Mira la submission que ja la té' }).getAttribute('href')).toBe(
      '/submissions/3',
    )
    expect(currentUrl()).toBe('/submissions/7/edit')
  })

  it('empties the text when it is left blank', async () => {
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'text' }), { target: { value: '  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    await screen.findByText('pàgina de la submission')
    expect(calls.find((call) => call.method === 'PUT').body.text).toBeNull()
  })

  it('does not send a blank title', async () => {
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'títol' }), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect((await screen.findByRole('alert')).textContent).toContain('El títol no pot estar en blanc.')
    expect(calls.some((call) => call.method === 'PUT')).toBe(false)
    expect(currentUrl()).toBe('/submissions/7/edit')
  })

  it('shows the field errors of the API (422) and keeps what was typed', async () => {
    fakeApi({
      'PUT /submissions/7': [
        422,
        {
          error: 'unprocessable_entity',
          message: 'Validation failed',
          details: { url: ['must start with http:// or https://'] },
        },
      ],
    })
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'url' }), { target: { value: 'ftp://example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect(await screen.findByText('url must start with http:// or https://')).toBeTruthy()
    expect(field('url').value).toBe('ftp://example.com')
    expect(currentUrl()).toBe('/submissions/7/edit')
    expect(screen.getByRole('button', { name: 'desa' }).disabled).toBe(false)
  })

  it('shows the error and stays when the API refuses the edit (403)', async () => {
    fakeApi({ 'PUT /submissions/7': [403, { error: 'forbidden', message: 'You can only edit your own submissions' }] })
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'títol' }), { target: { value: 'Un altre títol' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect((await screen.findByRole('alert')).textContent).toContain('You can only edit your own submissions')
    expect(field('títol').value).toBe('Un altre títol')
    expect(currentUrl()).toBe('/submissions/7/edit')
  })

  it('goes back to the submission without saving with cancel·la', async () => {
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    fireEvent.change(await screen.findByRole('textbox', { name: 'títol' }), { target: { value: 'Un altre títol' } })
    fireEvent.click(screen.getByRole('link', { name: 'cancel·la' }))

    expect(await screen.findByText('pàgina de la submission')).toBeTruthy()
    expect(currentUrl()).toBe('/submissions/7')
    expect(calls.some((call) => call.method === 'PUT')).toBe(false)
  })

  it('does not show the form to anybody else, and sends no edit request', async () => {
    setActiveApiKey(OTHER.apiKey)
    const calls = fakeApi()
    renderAt('/submissions/7/edit')

    expect(await screen.findByText('Només pots editar les teves submissions.')).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'títol' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Torna a la submission' }).getAttribute('href')).toBe('/submissions/7')
    expect(calls.some((call) => call.method === 'PUT')).toBe(false)
  })

  it('says when the submission does not exist (404)', async () => {
    fakeApi({ 'GET /submissions/7': [404, { error: 'not_found', message: 'Not found' }] })
    renderAt('/submissions/7/edit')

    expect(await screen.findByText('Aquesta submission no existeix.')).toBeTruthy()
  })

  it('is the page of /submissions/:id/edit in the app', async () => {
    fakeApi()
    render(
      <MemoryRouter initialEntries={['/submissions/7/edit']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'edita la submission' })).toBeTruthy()
  })
})

describe('edita | esborra on the submission (FE-10)', () => {
  const renderHeader = () => renderAt('/submissions/7', <SubmissionHeader submission={submission} />)

  it('shows edita and esborra to the author', async () => {
    fakeApi()
    renderHeader()

    expect((await screen.findByRole('link', { name: 'edita' })).getAttribute('href')).toBe('/submissions/7/edit')
    expect(screen.getByRole('button', { name: 'esborra' })).toBeTruthy()
  })

  it('shows nothing to anybody else', async () => {
    setActiveApiKey(OTHER.apiKey)
    const calls = fakeApi()
    renderHeader()

    await act(async () => {})
    expect(screen.queryByRole('link', { name: 'edita' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'esborra' })).toBeNull()
    expect(calls.some((call) => call.path.startsWith('/users'))).toBe(false)
  })

  it('deletes it after confirming and goes to newest', async () => {
    const calls = fakeApi()
    vi.stubGlobal('confirm', vi.fn(() => true))
    renderHeader()

    fireEvent.click(await screen.findByRole('button', { name: 'esborra' }))

    await waitFor(() => expect(currentUrl()).toBe('/newest'))
    expect(calls.some((call) => call.method === 'DELETE' && call.path === '/submissions/7')).toBe(true)
  })

  it('does not delete anything if the confirmation is cancelled', async () => {
    const calls = fakeApi()
    vi.stubGlobal('confirm', vi.fn(() => false))
    renderHeader()

    fireEvent.click(await screen.findByRole('button', { name: 'esborra' }))

    expect(calls.some((call) => call.method === 'DELETE')).toBe(false)
    expect(currentUrl()).toBe('/submissions/7')
  })

  it('shows the error and stays when the delete fails', async () => {
    fakeApi({ 'DELETE /submissions/7': [403, { error: 'forbidden', message: 'You can only delete your own submissions' }] })
    vi.stubGlobal('confirm', vi.fn(() => true))
    renderHeader()

    fireEvent.click(await screen.findByRole('button', { name: 'esborra' }))

    expect((await screen.findByRole('alert')).textContent).toContain('You can only delete your own submissions')
    expect(currentUrl()).toBe('/submissions/7')
    expect(screen.getByRole('button', { name: 'esborra' }).disabled).toBe(false)
  })

  it('shows the actions again for the right user when the active user changes', async () => {
    setActiveApiKey(OTHER.apiKey)
    fakeApi()
    renderHeader()
    await act(async () => {})
    expect(screen.queryByRole('link', { name: 'edita' })).toBeNull()

    act(() => setActiveApiKey(OWNER.apiKey))

    expect(await screen.findByRole('link', { name: 'edita' })).toBeTruthy()
  })
})
