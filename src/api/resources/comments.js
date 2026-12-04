import { del, get, post, put, segment } from '../core/client.js'

/** Latest comments of all users, newest first (flat list). */
export const list = (options) => get('/comments', options)

/** One comment with its subtree of replies. */
export const getById = (id, options) => get(`/comments/${segment(id)}`, options)

/** Adds a direct comment to a submission. */
export const addToSubmission = (submissionId, body, options) =>
  post(`/submissions/${segment(submissionId)}/comments`, { ...options, body: { body } })

/** Replies to a comment, at any depth. */
export const reply = (commentId, body, options) =>
  post(`/comments/${segment(commentId)}/replies`, { ...options, body: { body } })

/** Edits the text of own comment. */
export const update = (id, body, options) => put(`/comments/${segment(id)}`, { ...options, body: { body } })

/** Deletes own comment with all its replies. Resolves to null. */
export const remove = (id, options) => del(`/comments/${segment(id)}`, options)