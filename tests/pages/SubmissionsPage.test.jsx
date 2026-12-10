import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api'
import SubmissionsPage from '@/pages/SubmissionsPage.jsx'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

const submission = (over = {}) => ({
  id: 1,
  title: 'Sample submission',
  url: 'https://example.com',
  domain: 'example.com',
  text: null,
  submission_type: 'url',
  points: 5,
  comments_count: 2,
  user: { id: 2, username: 'alice' },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
})

/** Renders the page inside a router (the items contain links). */
const renderPage = (list) =>
  render(
    <MemoryRouter>
      <SubmissionsPage list={list} />
    </MemoryRouter>,
  )

beforeEach(() => {
  setActiveApiKey('test-key')
})

describe('SubmissionsPage', () => {
  it('loads and shows the news listing', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [submission({ title: 'Hello world' })]))

    renderPage()

    expect(await screen.findByText('Hello world')).toBeTruthy()
    expect(callOf(fetchMock, 0)[0]).toContain('list=news')
  })

  it('shows another listing when the list prop changes and refetches with the right list param', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, [submission({ id: 1, title: 'News item' })]),
      jsonResponse(200, [submission({ id: 2, title: 'Newest item' })]),
    )

    const { rerender } = renderPage('news')
    await screen.findByText('News item')

    rerender(
      <MemoryRouter>
        <SubmissionsPage list="newest" />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Newest item')).toBeTruthy()
    expect(callOf(fetchMock, 1)[0]).toContain('list=newest')
  })

  it('shows an empty state when there are no submissions', async () => {
    mockFetch(jsonResponse(200, []))

    renderPage()

    expect(await screen.findByText(/no hi ha cap submission/i)).toBeTruthy()
  })

  it('shows an error with a retry button when the API fails', async () => {
    mockFetch(jsonResponse(500, { message: 'Boom' }))

    renderPage()

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Torna-ho a provar' })).toBeTruthy()
  })
})

describe('SubmissionsPage: amagar (FE-18)', () => {
  it('hides a row with "amaga" and the row leaves the listing, without fetching again', async () => {
    const fetchMock = mockFetch(
      jsonResponse(200, [submission({ id: 1, title: 'Hide me' }), submission({ id: 2, title: 'Keep me' })]),
      jsonResponse(201, { hidden: true }),
    )

    renderPage()
    await screen.findByText('Hide me')

    fireEvent.click(screen.getAllByRole('button', { name: 'amaga' })[0])

    await waitFor(() => expect(screen.queryByText('Hide me')).toBeNull())
    expect(screen.getByText('Keep me')).toBeTruthy()
    expect(callOf(fetchMock, 1)[0]).toMatch(/\/submissions\/1\/hidden$/)
    expect(fetchMock).toHaveBeenCalledTimes(2) // the list is not loaded again
  })
})
