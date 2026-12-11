import { del, post, segment } from '../core/client.js'

// favorite* resolve to {favorited: true}; unfavorite* resolve to null (204).
// The lists of favorites are in users.js (listFavoriteSubmissions / listFavoriteComments).

export const favoriteSubmission = (submissionId, options) =>
  post(`/submissions/${segment(submissionId)}/favorites`, options)

export const unfavoriteSubmission = (submissionId, options) =>
  del(`/submissions/${segment(submissionId)}/favorites`, options)

export const favoriteComment = (commentId, options) => post(`/comments/${segment(commentId)}/favorites`, options)

export const unfavoriteComment = (commentId, options) => del(`/comments/${segment(commentId)}/favorites`, options)