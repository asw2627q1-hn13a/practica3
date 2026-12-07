import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import SubmitPage from '@/features/submit/SubmitPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../../helpers.js'

/** Renders the submit page at /submit, plus the current URL to check where it goes. */
function renderSubmit() {
  return render(
    <MemoryRouter initialEntries={['/submit']}>
      <Routes>
        <Route path="*" element={<SubmitPage />} />
      </Routes>
      <CurrentUrl />
    </MemoryRouter>,
  )
}

function CurrentUrl() {
  const { pathname } = useLocation()
  return <output data-testid="url">{pathname}</output>
}

const currentUrl = () => screen.getByTestId('url').textContent
const field = (name) => screen.getByRole('textbox', { name })
const type = (name, value) => fireEvent.change(field(name), { target: { value } })
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'submit' }))
const sentBody = (fetchMock) => JSON.parse(callOf(fetchMock)[1].body)

const created = (over = {}) => ({ id: 42, title: 'Hello', submission_type: 'url', ...over })

beforeEach(() => setActiveApiKey('key-alice'))

describe('SubmitPage (FE-09)', () => {
  it('shows the form: title, url, text and the HN hint', () => {
    renderSubmit()

    expect(screen.getByRole('heading', { name: 'Submit' })).toBeTruthy()
    expect(field('title')).toBeTruthy()
    expect(field('url')).toBeTruthy()
    expect(field('text')).toBeTruthy()
    expect(screen.getByText(/to submit a question/)).toBeTruthy()
  })

  it('creates a url submission with the active user and goes to newest', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('title', '  Hello  ')
    type('url', ' https://example.com ')
    submit()

    await screen.findByText('/newest')
    const [url, init] = callOf(fetchMock)
    expect(url).toMatch(/\/submissions$/)
    expect(init.method).toBe('POST')
    expect(init.headers['X-API-KEY']).toBe('key-alice')
    expect(sentBody(fetchMock)).toEqual({ title: 'Hello', url: 'https://example.com', text: null })
  })

  it('creates an ask when the url is blank', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created({ submission_type: 'ask' })))
    renderSubmit()

    type('title', 'Ask HN: why?')
    type('url', '   ')
    type('text', 'Just curious')
    submit()

    await screen.findByText('/newest')
    expect(sentBody(fetchMock)).toEqual({ title: 'Ask HN: why?', url: null, text: 'Just curious' })
  })

  it('does not send anything with a blank title', () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('title', '   ')
    submit()

    expect(screen.getByRole('alert').textContent).toContain("Title can't be blank")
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

    type('title', 'Hello')
    type('url', 'ftp://example.com')
    submit()

    expect(await screen.findByText('url must start with http:// or https://')).toBeTruthy()
    expect(field('url').value).toBe('ftp://example.com')
    expect(currentUrl()).toBe('/submit')
    expect(screen.getByRole('button', { name: 'submit' }).disabled).toBe(false)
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

    type('title', 'Hello again')
    type('url', 'https://example.com')
    submit()

    expect(await screen.findByText('This URL has already been submitted')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'See the existing submission' })
    expect(link.getAttribute('href')).toBe('/submissions/7')
  })

  it('shows an error when the server cannot be reached', async () => {
    mockFetch(new TypeError('Failed to fetch'))
    renderSubmit()

    type('title', 'Hello')
    submit()

    expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach the server')
  })

  it('disables the button while sending, so it is not created twice', async () => {
    const fetchMock = mockFetch(jsonResponse(201, created()))
    renderSubmit()

    type('title', 'Hello')
    const button = screen.getByRole('button', { name: 'submit' })
    fireEvent.click(button)
    fireEvent.click(button)

    expect(screen.getByRole('button', { name: 'submitting…' }).disabled).toBe(true)
    await screen.findByText('/newest')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('asks to choose a user when there is no active user', () => {
    setActiveApiKey(null)
    renderSubmit()

    expect(screen.getByText('Choose a user in the top bar to submit.').getAttribute('role')).toBe('status')
  })

  it('is the page of /submit in the app', () => {
    render(
      <MemoryRouter initialEntries={['/submit']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Submit' })).toBeTruthy()
  })
})
