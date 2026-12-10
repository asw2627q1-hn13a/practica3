import { useEffect, useState } from 'react'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../../api'
import { findUserByApiKey } from '../../config/users.js'

/**
 * Whether the active user has hidden one submission (FE-18).
 *
 * The Submission object does not say it, so it is read from the hidden listing
 * GET /users/{id}/hidden and the id is looked for in it. The listing is loaded
 * again when the active user changes.
 *
 * Status:
 *   'no-user'  the api-key is not one of the hardcoded users: no request is made.
 *   'loading'  the listing is being read.
 *   'error'    the listing could not be read (the page still shows the submission).
 *   'ready'    `hidden` is true or false.
 *
 * `setHidden(value)` changes `hidden` after a hide/unhide, so the button shows the
 * new state without reading the listing again.
 *
 * @param {string|number} submissionId  the id from the URL is a string; it is compared as a string.
 * @returns {{status: 'no-user'|'loading'|'error'|'ready', hidden: boolean, setHidden: (value: boolean) => void}}
 */
export function useIsHidden(submissionId) {
  const [apiKey, setApiKey] = useState(() => getActiveApiKey())
  const [result, setResult] = useState(null) // { key, hidden } | { key, error }

  useEffect(() => {
    const unsubscribe = onActiveApiKeyChange(setApiKey)
    return () => {
      unsubscribe()
    }
  }, [])

  const userId = findUserByApiKey(apiKey)?.userId
  // What is being read. A result for another key or submission is old.
  const key = `${apiKey}|${submissionId}`

  useEffect(() => {
    if (userId == null) return undefined
    const controller = new AbortController()

    users
      .listHidden(userId, { signal: controller.signal })
      .then((items) => {
        const hidden = items.some((s) => String(s.id) === String(submissionId))
        setResult({ key, hidden })
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setResult({ key, error })
      })

    return () => controller.abort()
  }, [userId, key, submissionId])

  const setHidden = (hidden) => setResult((r) => (r && r.key === key && !r.error ? { ...r, hidden } : r))

  if (userId == null) return { status: 'no-user', hidden: false, setHidden }
  const current = result?.key === key ? result : null
  if (!current) return { status: 'loading', hidden: false, setHidden }
  if (current.error) return { status: 'error', hidden: false, setHidden }
  return { status: 'ready', hidden: current.hidden, setHidden }
}
