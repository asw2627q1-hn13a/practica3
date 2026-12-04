import { del, post, segment } from '../core/client.js'

// The list of hidden submissions is in users.js (listHidden).

/** Hides a submission from the active user's listings. Resolves to {hidden: true}. */
export const hide = (submissionId, options) => post(`/submissions/${segment(submissionId)}/hidden`, options)

/** Shows it again. Resolves to null (204). */
export const unhide = (submissionId, options) => del(`/submissions/${segment(submissionId)}/hidden`, options)