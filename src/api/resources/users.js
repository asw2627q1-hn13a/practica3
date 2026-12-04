import { del, get, put, segment } from '../core/client.js'

const userPath = (id) => `/users/${segment(id)}`

/** Profile of any user. `email` is only present for the active user. */
export const getById = (id, options) => get(userPath(id), options)

/** Edits own profile. @param {{about?: string|null, email?: string|null}} data */
export const update = (id, data, options) => put(userPath(id), { ...options, body: data })

/**
 * Uploads a new avatar and/or banner (multipart/form-data). At least one is required.
 * @param {{avatar?: File, banner?: File}} files
 */
export const uploadImages = (id, { avatar, banner } = {}, options) => {
  const formData = new FormData()
  if (avatar) formData.append('avatar', avatar)
  if (banner) formData.append('banner', banner)
  return put(`${userPath(id)}/images`, { ...options, formData })
}

/** Restores the default image. @param {'avatar'|'banner'} kind */
export const resetImage = (id, kind, options) => del(`${userPath(id)}/images/${segment(kind)}`, options)

// Public listings of any user
export const listSubmissions = (id, options) => get(`${userPath(id)}/submissions`, options)
export const listComments = (id, options) => get(`${userPath(id)}/comments`, options)
export const listThreads = (id, options) => get(`${userPath(id)}/threads`, options)
export const listFavoriteSubmissions = (id, options) => get(`${userPath(id)}/favorites/submissions`, options)
export const listFavoriteComments = (id, options) => get(`${userPath(id)}/favorites/comments`, options)

// Private listings: only for the active user (403 for any other id)
export const listHidden = (id, options) => get(`${userPath(id)}/hidden`, options)
export const listUpvotedSubmissions = (id, options) => get(`${userPath(id)}/upvoted/submissions`, options)
export const listUpvotedComments = (id, options) => get(`${userPath(id)}/upvoted/comments`, options)