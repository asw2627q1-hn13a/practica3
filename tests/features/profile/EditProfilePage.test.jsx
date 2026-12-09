import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import App from '@/App.jsx'
import EditProfilePage from '@/features/profile/EditProfilePage.jsx'
import { MAX_IMAGE_BYTES, validateImage } from '@/features/profile/imageValidation.js'
import { callOf, jsonResponse, mockFetch } from '../../helpers.js'

/** Profile of alice as another user sees it (the API sends no email). */
const alice = {
  id: 2,
  username: 'alice',
  about: 'I like Rails',
  karma: 12,
  avatar_url: 'https://api.test/avatar.png',
  banner_url: 'https://api.test/banner.png',
  created_at: '2026-10-01T09:00:00Z',
}

/** The same profile when alice is the active user (the API sends the email). */
const ownAlice = { ...alice, email: 'alice@example.com' }

function renderEdit(url = '/users/2/edit') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/users/:id/edit" element={<EditProfilePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** A File; `size` overrides the real size (to test the 5 MB limit without 5 MB of data). */
function imageFile(name, type, size) {
  const file = new File(['x'], name, { type })
  if (size !== undefined) Object.defineProperty(file, 'size', { value: size })
  return file
}

const chooseFile = (label, file) => fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } })
const submitForm = () => fireEvent.submit(screen.getByRole('button', { name: 'desa' }).closest('form'))
const pathOf = (fetchMock, n) => new URL(callOf(fetchMock, n)[0]).pathname.replace(/^\/api\/v1/, '')

beforeEach(() => {
  setActiveApiKey('key-alice')
})

describe('validateImage (FE-21)', () => {
  it('accepts PNG, JPEG, GIF and WebP images of 5 MB or less', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/gif', 'image/webp']) {
      expect(validateImage(imageFile('a', type, MAX_IMAGE_BYTES))).toBeNull()
    }
    expect(validateImage(null)).toBeNull()
  })

  it('rejects other types and files bigger than 5 MB', () => {
    expect(validateImage(imageFile('a.pdf', 'application/pdf'))).toMatch(/PNG, JPEG, GIF o WebP/)
    expect(validateImage(imageFile('a.png', 'image/png', MAX_IMAGE_BYTES + 1))).toMatch(/5 MB/)
  })
})

describe('EditProfilePage (FE-21)', () => {
  it('shows the form with the current about, email and images', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice))
    renderEdit()

    expect(await screen.findByLabelText('sobre mi:')).toBeTruthy()
    expect(screen.getByLabelText('sobre mi:').value).toBe('I like Rails')
    expect(screen.getByLabelText('correu:').value).toBe('alice@example.com')
    expect(screen.getByRole('img', { name: 'avatar de alice' }).getAttribute('src')).toBe(alice.avatar_url)
    expect(screen.getByRole('img', { name: 'banner de alice' }).getAttribute('src')).toBe(alice.banner_url)
    expect(screen.getByRole('link', { name: 'cancel·la' }).getAttribute('href')).toBe('/users/2')
    expect(pathOf(fetchMock, 0)).toBe('/users/2')
  })

  it('saves about and email with PUT /users/{id} and says so', async () => {
    const saved = { ...ownAlice, about: 'Now I like React', email: 'new@example.com' }
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, saved))
    renderEdit()

    fireEvent.change(await screen.findByLabelText('sobre mi:'), { target: { value: 'Now I like React' } })
    fireEvent.change(screen.getByLabelText('correu:'), { target: { value: 'new@example.com' } })
    submitForm()

    expect(await screen.findByText('Perfil actualitzat.')).toBeTruthy()
    const [, init] = callOf(fetchMock, 1)
    expect(pathOf(fetchMock, 1)).toBe('/users/2')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ about: 'Now I like React', email: 'new@example.com' })
    expect(fetchMock).toHaveBeenCalledTimes(2) // no image chosen: no upload
  })

  it('shows the 422 of the API and keeps what the user typed', async () => {
    mockFetch(
      jsonResponse(200, ownAlice),
      jsonResponse(422, { error: 'unprocessable_entity', message: 'Validation failed', details: { email: ['is invalid'] } }),
    )
    renderEdit()

    fireEvent.change(await screen.findByLabelText('correu:'), { target: { value: 'not-an-email' } })
    submitForm()

    expect((await screen.findByRole('alert')).textContent).toContain('Validation failed')
    expect(screen.getByText('email is invalid')).toBeTruthy()
    expect(screen.getByLabelText('correu:').value).toBe('not-an-email')
    expect(screen.queryByText('Perfil actualitzat.')).toBeNull()
  })

  it('uploads a new avatar and banner as multipart and shows the new images', async () => {
    const uploaded = { ...ownAlice, avatar_url: 'https://api.test/new-avatar.png', banner_url: 'https://api.test/new-banner.png' }
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, ownAlice), jsonResponse(200, uploaded))
    renderEdit()

    await screen.findByLabelText('avatar:')
    const avatar = imageFile('me.png', 'image/png')
    const banner = imageFile('sky.webp', 'image/webp')
    chooseFile('avatar:', avatar)
    chooseFile('banner:', banner)
    submitForm()

    expect(await screen.findByText('Perfil actualitzat.')).toBeTruthy()
    const [, init] = callOf(fetchMock, 2)
    expect(pathOf(fetchMock, 2)).toBe('/users/2/images')
    expect(init.method).toBe('PUT')
    expect(init.body).toBeInstanceOf(FormData)
    expect(init.body.get('avatar').name).toBe('me.png')
    expect(init.body.get('banner').name).toBe('sky.webp')
    expect(screen.getByRole('img', { name: 'avatar de alice' }).getAttribute('src')).toBe(uploaded.avatar_url)
    expect(screen.getByRole('img', { name: 'banner de alice' }).getAttribute('src')).toBe(uploaded.banner_url)
  })

  it('sends only the chosen image', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, ownAlice), jsonResponse(200, ownAlice))
    renderEdit()

    await screen.findByLabelText('banner:')
    chooseFile('banner:', imageFile('sky.gif', 'image/gif'))
    submitForm()

    await screen.findByText('Perfil actualitzat.')
    const body = callOf(fetchMock, 2)[1].body
    expect(body.get('banner').name).toBe('sky.gif')
    expect(body.has('avatar')).toBe(false)
  })

  it('does not send anything when a chosen file is not a valid image', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice))
    renderEdit()

    await screen.findByLabelText('avatar:')
    chooseFile('avatar:', imageFile('cv.pdf', 'application/pdf'))
    chooseFile('banner:', imageFile('huge.png', 'image/png', MAX_IMAGE_BYTES + 1))

    expect(screen.getByText('El fitxer ha de ser una imatge PNG, JPEG, GIF o WebP.')).toBeTruthy()
    expect(screen.getByText('La imatge no pot pesar més de 5 MB.')).toBeTruthy()
    submitForm()
    expect(fetchMock).toHaveBeenCalledTimes(1) // only the GET of the profile
  })

  it('shows the 422 of the image upload', async () => {
    mockFetch(
      jsonResponse(200, ownAlice),
      jsonResponse(200, ownAlice),
      jsonResponse(422, {
        error: 'unprocessable_entity',
        message: 'Validation failed',
        details: { avatar: ['must be a PNG, JPEG, GIF or WebP image'] },
      }),
    )
    renderEdit()

    await screen.findByLabelText('avatar:')
    chooseFile('avatar:', imageFile('fake.png', 'image/png'))
    submitForm()

    expect(await screen.findByText('avatar must be a PNG, JPEG, GIF or WebP image')).toBeTruthy()
  })

  it('resets the avatar to the default image after confirming', async () => {
    const reset = { ...ownAlice, avatar_url: 'https://api.test/default-avatar.png' }
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, reset))
    const confirm = vi.fn(() => true)
    vi.stubGlobal('confirm', confirm)
    renderEdit()

    fireEvent.click(await screen.findByRole('button', { name: "restableix l'avatar" }))

    expect(await screen.findByText("S'ha restablert l'avatar.")).toBeTruthy()
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(pathOf(fetchMock, 1)).toBe('/users/2/images/avatar')
    expect(callOf(fetchMock, 1)[1].method).toBe('DELETE')
    expect(screen.getByRole('img', { name: 'avatar de alice' }).getAttribute('src')).toBe(reset.avatar_url)
  })

  it('resets the banner with DELETE /users/{id}/images/banner', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, ownAlice))
    vi.stubGlobal('confirm', vi.fn(() => true))
    renderEdit()

    fireEvent.click(await screen.findByRole('button', { name: 'restableix el banner' }))

    expect(await screen.findByText("S'ha restablert el banner.")).toBeTruthy()
    expect(pathOf(fetchMock, 1)).toBe('/users/2/images/banner')
  })

  it('does not reset anything when the user cancels the confirmation', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice))
    vi.stubGlobal('confirm', vi.fn(() => false))
    renderEdit()

    fireEvent.click(await screen.findByRole('button', { name: "restableix l'avatar" }))

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("does not let you edit someone else's profile", async () => {
    const fetchMock = mockFetch(jsonResponse(200, alice)) // no email: not the active user's profile
    renderEdit()

    expect(await screen.findByText('Només pots editar el teu propi perfil.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'desa' })).toBeNull()
    expect(screen.queryByLabelText('sobre mi:')).toBeNull()
    expect(screen.getByRole('link', { name: 'Torna al perfil' }).getAttribute('href')).toBe('/users/2')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(callOf(fetchMock, 0)[1].method).toBe('GET')
  })

  it('loads the profile again when the active user changes', async () => {
    const fetchMock = mockFetch(jsonResponse(200, ownAlice), jsonResponse(200, alice))
    renderEdit()
    await screen.findByLabelText('sobre mi:')

    act(() => setActiveApiKey('key-bob'))

    expect(await screen.findByText('Només pots editar el teu propi perfil.')).toBeTruthy()
    expect(callOf(fetchMock, 1)[1].headers['X-API-KEY']).toBe('key-bob')
  })

  it('says when the user does not exist (404)', async () => {
    mockFetch(jsonResponse(404, { error: 'not_found', message: 'User with id=999 not found' }))
    renderEdit('/users/999/edit')

    expect(await screen.findByText('Aquest usuari no existeix.')).toBeTruthy()
  })

  it('shows other errors with a retry button', async () => {
    mockFetch(jsonResponse(500, { error: 'internal_server_error', message: 'Boom' }), jsonResponse(200, ownAlice))
    renderEdit()

    expect((await screen.findByRole('alert')).textContent).toContain('Boom')
    fireEvent.click(screen.getByRole('button', { name: 'Torna-ho a provar' }))

    expect(await screen.findByLabelText('sobre mi:')).toBeTruthy()
  })

  it('is the page of /users/:id/edit in the app', async () => {
    mockFetch(jsonResponse(200, ownAlice))
    render(
      <MemoryRouter initialEntries={['/users/2/edit']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByLabelText('sobre mi:')).toBeTruthy()
  })
})
