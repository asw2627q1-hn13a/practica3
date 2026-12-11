import { del, get, post, put, segment } from '../core/client.js'

/**
 * Submissions listing.
 * @param {{list?: 'news'|'newest'|'ask', q?: string}} [params]
 *   `list` defaults to news in the API; `q` searches in the title.
 */
export const list = (params = {}, options) =>
  get('/submissions', { ...options, query: { list: params.list, q: params.q } })

/** One submission with its comment tree (`comments`, each with `replies`). */
export const getById = (id, options) => get(`/submissions/${segment(id)}`, options)

/** @param {{title: string, url?: string|null, text?: string|null}} data */
export const create = (data, options) => post('/submissions', { ...options, body: data })

/** Partial update of own submission: only the fields sent change. */
export const update = (id, data, options) => put(`/submissions/${segment(id)}`, { ...options, body: data })

/** Deletes own submission (and its comments). Resolves to null. */
export const remove = (id, options) => del(`/submissions/${segment(id)}`, options)