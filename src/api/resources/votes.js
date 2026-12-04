import { del, post, segment } from '../core/client.js'

// All four resolve to {points}: the updated points of the element.

export const voteSubmission = (submissionId, options) =>
  post(`/submissions/${segment(submissionId)}/votes`, options)

export const unvoteSubmission = (submissionId, options) =>
  del(`/submissions/${segment(submissionId)}/votes`, options)

export const voteComment = (commentId, options) => post(`/comments/${segment(commentId)}/votes`, options)

export const unvoteComment = (commentId, options) => del(`/comments/${segment(commentId)}/votes`, options)