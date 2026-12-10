import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import SubmitPage from '@/pages/SubmitPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

/** Renders the submit page at /submit, plus the current URL to check where it goes. */
function renderSubmit() {
  return render(
    <MemoryRouter initialEntries={['/submit']}>
      <Routes>
        <Route path="/submit" element={<SubmitPage />} />
        <Route path="*" element={<p>altra pàgina</p>} />
      </Routes>
      <CurrentUrl />
      <GoTo />
    </MemoryRouter>,
  )
}

function CurrentUrl() {
  const { pathname } = useLocation()
  return <output data-testid="url">{pathname}</output>
}

/** A button that leaves the page, like clicking a link of the top bar. */
function GoTo() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate('/ask')}>
      ves a ask
    </button>
  )
}

const currentUrl = () => screen.getByTestId('url').textContent
const field = (name) => screen.getByRole('textbox', { name })
const type = (name, value) => fireEvent.change(field(name), { target: { value } })
const submitButton = () => screen.getByRole('button', { name: /^envia/ })
const submit = () => fireEvent.click(submitButton())
const sentBody = (fetchMock) => JSON.parse(callOf(fetchMock)[1].body)

const created = (over = {}) => ({ id: 42, title: 'Hola', submission_type: 'url', ...over })

beforeEach(() => setActiveApiKey('key-alice'))

describe('SubmitPage (FE-09)', () => {
  it('shows the form: títol, url, text and the hint', () => {
    renderSubmit()

    expect(screen.getByRole('heading', { name: 'submit' })).toBeTruthy()
    expect(field('títol')).toBeTruthy()
    expect(field('url')).toBeTruthy()
    expect(field('text')).toBeTruthy()
    expect(screen.getByText(/per enviar una pregunta/)).toBeTruthy()
  })

  it('creates a url submission with the active user and goes to newest', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('títol', '  Hola  ')
    type('url', ' https://example.com ')
    submit()

    await screen.findByText('/newest')
    const [url, init] = callOf(fetchMock)
    expect(url).toMatch(/\/submissions$/)
    expect(init.method).toBe('POST')
    expect(init.headers['X-API-KEY']).toBe('key-alice')
    expect(sentBody(fetchMock)).toEqual({ title: 'Hola', url: 'https://example.com', text: null })
  })

  it('creates an ask when the url is blank', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created({ submission_type: 'ask' })))
    renderSubmit()

    type('títol', 'Ask HN: per què?')
    type('url', '   ')
    type('text', 'Només curiositat')
    submit()

    await screen.findByText('/newest')
    expect(sentBody(fetchMock)).toEqual({ title: 'Ask HN: per què?', url: null, text: 'Només curiositat' })
  })

  it('does not send anything with a blank title', () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('títol', '   ')
    submit()

    expect(screen.getByRole('alert').textContent).toContain('El títol no pot estar en blanc.')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(currentUrl()).toBe('/submit')
  })

  it('shows the field errors of the API (422) and keeps what was typed', async () => {
    mockFetch(
      jsonResponse(422, {
        error: 'unprocessable_entity',
        message: 'Validation failed',
        details: { url: ['must start with http:// or https://'] },
      }),
    )
    renderSubmit()

    type('títol', 'Hola')
    type('url', 'ftp://example.com')
    submit()

    expect(await screen.findByText('url must start with http:// or https://')).toBeTruthy()
    expect(field('url').value).toBe('ftp://example.com')
    expect(currentUrl()).toBe('/submit')
    expect(submitButton().disabled).toBe(false)
  })

  it('links to the existing submission when the url is already submitted (409)', async () => {
    mockFetch(
      jsonResponse(409, {
        error: 'conflict',
        message: 'This URL has already been submitted',
        details: { existing_submission_id: 7 },
      }),
    )
    renderSubmit()

    type('títol', 'Hola un altre cop')
    type('url', 'https://example.com')
    submit()

    expect((await screen.findByRole('alert')).textContent).toContain("Aquesta URL ja s'ha enviat.")
    const link = screen.getByRole('link', { name: 'Mira la submission que ja la té' })
    expect(link.getAttribute('href')).toBe('/submissions/7')
  })

  it('shows an error when the server cannot be reached', async () => {
    mockFetch(new TypeError('Failed to fetch'))
    renderSubmit()

    type('títol', 'Hola')
    submit()

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(currentUrl()).toBe('/submit')
  })

  it('disables the button while sending, so it is not created twice', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('títol', 'Hola')
    const button = submitButton()
    fireEvent.click(button)
    fireEvent.click(button)

    expect(screen.getByRole('button', { name: 'enviant…' }).disabled).toBe(true)
    await screen.findByText('/newest')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('stays on the page the user went to if the answer arrives later', async () => {
    let answer
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    )
    renderSubmit()

    type('títol', 'Hola')
    submit()
    fireEvent.click(screen.getByRole('button', { name: 'ves a ask' }))
    expect(currentUrl()).toBe('/ask')

    await act(async () => answer(jsonResponse(201, created())))

    expect(currentUrl()).toBe('/ask')
  })

  it('asks to choose a user when there is no active user', () => {
    setActiveApiKey(null)
    renderSubmit()

    expect(screen.getByText('Tria un usuari a la barra de dalt per poder enviar.').getAttribute('role')).toBe('status')
  })

  it('is the page of /submit in the app', () => {
    mockFetch(jsonResponse(200, []))
    render(
      <MemoryRouter initialEntries={['/submit']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'submit' })).toBeTruthy()
  })
})
