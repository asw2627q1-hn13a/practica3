import { useEffect, useState } from 'react'
import { getActiveApiKey, onActiveApiKeyChange } from '../../api'
import { findUserByApiKey } from '../../config/users.js'

/**
 * Loads one private listing of the active user (FE-20): hidden submissions,
 * upvoted submissions or upvoted comments.
 *
 * The API paths contain the NUMERIC id of the user (/users/{id}/hidden), which
 * is not the api-key, so it is taken from the hardcoded users (config/users.js).
 * The listing is loaded again when the active user changes (user selector) and
 * when `retry()` is called.
 *
 * @param {(userId: number, options: {signal: AbortSignal}) => Promise<object[]>} fetchList
 *   one of users.listHidden / listUpvotedSubmissions / listUpvotedComments. It must be a
 *   stable reference (a module-level function), not one created on every render.
 * @returns {{status: 'no-user'|'loading'|'error'|'ready', items: object[]|null, error: Error|null, retry: () => void}}
 */
export function usePrivateList(fetchList) {
  const [apiKey, setApiKey] = useState(() => getActiveApiKey())
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState(null) // { key, items } | { key, error }

  useEffect(() => {
    const unsubscribe = onActiveApiKeyChange(setApiKey)
    return () => {
      unsubscribe()
    }
  }, [])

  const userId = findUserByApiKey(apiKey)?.userId
  // What is being loaded. A result for another key is old, so we show "loading".
  const key = `${apiKey}|${reloadCount}`

  useEffect(() => {
    if (userId == null) return undefined
    const controller = new AbortController()

    fetchList(userId, { signal: controller.signal })
      .then((items) => setResult({ key, items }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setResult({ key, error })
      })

    return () => controller.abort()
  }, [fetchList, userId, key])

  const retry = () => setReloadCount((count) => count + 1)

  if (userId == null) return { status: 'no-user', items: null, error: null, retry }
  const current = result?.key === key ? result : null
  if (!current) return { status: 'loading', items: null, error: null, retry }
  if (current.error) return { status: 'error', items: null, error: current.error, retry }
  return { status: 'ready', items: current.items, error: null, retry }
}
