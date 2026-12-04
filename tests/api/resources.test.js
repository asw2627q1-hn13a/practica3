// Every API operation: which method, path, query and body it sends.
import { beforeEach, describe, expect, it } from 'vitest'
import { setActiveApiKey } from '@/api/core/activeUser.js'
import { getBaseUrl } from '@/api/core/client.js'
import * as api from '@/api/index.js'
import { callOf, jsonResponse, mockFetch } from '../helpers.js'

const url = (path) => `${getBaseUrl()}${path}`

// Runs `call` against a fake API answering `response` and returns [url, init] of the request.
async function sent(call, response = jsonResponse(200, {})) {
  const fetchMock = mockFetch(response)
  await call()
  return callOf(fetchMock)
}

const noContent = () => new Response(null, { status: 204 })

describe('submissions', () => {
  beforeEach(() => setActiveApiKey('key-alice'))

  it('list: GET /submissions?list=', async () => {
    const [u, init] = await sent(() => api.submissions.list({ list: 'newest' }))
    expect(u).toBe(url('/submissions?list=newest'))
    expect(init.method).toBe('GET')
  })

  it('list without params: GET /submissions', async () => {
    const [u] = await sent(() => api.submissions.list())
    expect(u).toBe(url('/submissions'))
  })

  it('list with search: GET /submissions?q=', async () => {
    const [u] = await sent(() => api.submissions.list({ q: 'rails' }))
    expect(u).toBe(url('/submissions?q=rails'))
  })

  it('getById: GET /submissions/{id}', async () => {
    const [u, init] = await sent(() => api.submissions.getById(7))
    expect(u).toBe(url('/submissions/7'))
    expect(init.method).toBe('GET')
  })

  it('create: POST /submissions with the data', async () => {
    const data = { title: 'Hi', url: 'https://a.com' }
    const [u, init] = await sent(() => api.submissions.create(data), jsonResponse(201, { id: 1 }))
    expect(u).toBe(url('/submissions'))
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual(data)
  })

  it('update: PUT /submissions/{id}', async () => {
    const [u, init] = await sent(() => api.submissions.update(7, { title: 'New' }))
    expect(u).toBe(url('/submissions/7'))
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ title: 'New' })
  })

  it('remove: DELETE /submissions/{id}', async () => {
    const [u, init] = await sent(() => api.submissions.remove(7), noContent())
    expect(u).toBe(url('/submissions/7'))
    expect(init.method).toBe('DELETE')
  })
})

describe('comments', () => {
  it('list: GET /comments', async () => {
    const [u, init] = await sent(() => api.comments.list())
    expect(u).toBe(url('/comments'))
    expect(init.method).toBe('GET')
  })

  it('getById: GET /comments/{id}', async () => {
    const [u] = await sent(() => api.comments.getById(21))
    expect(u).toBe(url('/comments/21'))
  })

  it('addToSubmission: POST /submissions/{id}/comments with {body}', async () => {
    const [u, init] = await sent(() => api.comments.addToSubmission(7, 'Great'), jsonResponse(201, {}))
    expect(u).toBe(url('/submissions/7/comments'))
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ body: 'Great' })
  })

  it('reply: POST /comments/{id}/replies with {body}', async () => {
    const [u, init] = await sent(() => api.comments.reply(21, 'Thanks'), jsonResponse(201, {}))
    expect(u).toBe(url('/comments/21/replies'))
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ body: 'Thanks' })
  })

  it('update: PUT /comments/{id} with {body}', async () => {
    const [u, init] = await sent(() => api.comments.update(21, 'Edited'))
    expect(u).toBe(url('/comments/21'))
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ body: 'Edited' })
  })

  it('remove: DELETE /comments/{id}', async () => {
    const [u, init] = await sent(() => api.comments.remove(21), noContent())
    expect(u).toBe(url('/comments/21'))
    expect(init.method).toBe('DELETE')
  })
})

describe('votes', () => {
  it.each([
    ['voteSubmission', 'POST', '/submissions/7/votes'],
    ['unvoteSubmission', 'DELETE', '/submissions/7/votes'],
    ['voteComment', 'POST', '/comments/7/votes'],
    ['unvoteComment', 'DELETE', '/comments/7/votes'],
  ])('%s: %s %s', async (name, method, path) => {
    const [u, init] = await sent(() => api.votes[name](7), jsonResponse(200, { points: 3 }))
    expect(u).toBe(url(path))
    expect(init.method).toBe(method)
  })

  it('resolves to the updated points', async () => {
    mockFetch(jsonResponse(201, { points: 13 }))
    expect(await api.votes.voteSubmission(7)).toEqual({ points: 13 })
  })
})

describe('favorites', () => {
  it.each([
    ['favoriteSubmission', 'POST', '/submissions/7/favorites', jsonResponse(201, { favorited: true })],
    ['unfavoriteSubmission', 'DELETE', '/submissions/7/favorites', noContent()],
    ['favoriteComment', 'POST', '/comments/7/favorites', jsonResponse(201, { favorited: true })],
    ['unfavoriteComment', 'DELETE', '/comments/7/favorites', noContent()],
  ])('%s: %s %s', async (name, method, path, response) => {
    const [u, init] = await sent(() => api.favorites[name](7), response)
    expect(u).toBe(url(path))
    expect(init.method).toBe(method)
  })
})

describe('hidden', () => {
  it('hide: POST /submissions/{id}/hidden', async () => {
    const [u, init] = await sent(() => api.hidden.hide(7), jsonResponse(201, { hidden: true }))
    expect(u).toBe(url('/submissions/7/hidden'))
    expect(init.method).toBe('POST')
  })

  it('unhide: DELETE /submissions/{id}/hidden', async () => {
    const [u, init] = await sent(() => api.hidden.unhide(7), noContent())
    expect(u).toBe(url('/submissions/7/hidden'))
    expect(init.method).toBe('DELETE')
  })
})

describe('users', () => {
  it.each([
    ['getById', '/users/2'],
    ['listSubmissions', '/users/2/submissions'],
    ['listComments', '/users/2/comments'],
    ['listThreads', '/users/2/threads'],
    ['listFavoriteSubmissions', '/users/2/favorites/submissions'],
    ['listFavoriteComments', '/users/2/favorites/comments'],
    ['listHidden', '/users/2/hidden'],
    ['listUpvotedSubmissions', '/users/2/upvoted/submissions'],
    ['listUpvotedComments', '/users/2/upvoted/comments'],
  ])('%s: GET %s', async (name, path) => {
    const [u, init] = await sent(() => api.users[name](2), jsonResponse(200, []))
    expect(u).toBe(url(path))
    expect(init.method).toBe('GET')
  })

  it('update: PUT /users/{id} with about and email', async () => {
    const [u, init] = await sent(() => api.users.update(2, { about: 'Hi', email: 'a@b.com' }))
    expect(u).toBe(url('/users/2'))
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ about: 'Hi', email: 'a@b.com' })
  })

  it('uploadImages: PUT /users/{id}/images as multipart with only the files given', async () => {
    const avatar = new Blob(['x'], { type: 'image/png' })
    const [u, init] = await sent(() => api.users.uploadImages(2, { avatar }))

    expect(u).toBe(url('/users/2/images'))
    expect(init.method).toBe('PUT')
    expect(init.body instanceof FormData).toBe(true)
    expect(init.body.has('avatar')).toBe(true)
    expect(init.body.has('banner')).toBe(false)
  })

  it('resetImage: DELETE /users/{id}/images/{kind}', async () => {
    const [u, init] = await sent(() => api.users.resetImage(2, 'banner'))
    expect(u).toBe(url('/users/2/images/banner'))
    expect(init.method).toBe('DELETE')
  })
})