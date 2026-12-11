import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../../api'
import { findUserByApiKey } from '../../config/users.js'
import { VotesContext } from './votesContext.js'

const EMPTY = { submissions: new Set(), comments: new Set() }

/**
 * Knows which submissions and comments the active user has already voted (FE-16).
 *
 * The API does not mark the items of a listing as voted, so the ids come from
 * the private listings of the user (GET /users/{id}/upvoted/submissions and
 * /upvoted/comments). They are loaded once per active user, and only when some
 * component with a vote arrow asks for them (`request`): pages without arrows
 * make no extra request. They are kept here, so the state of the votes survives
 * a page change, and it is loaded again when the user is changed in the selector.
 * After a reload it comes from the API again.
 *
 * The numeric id of the user is taken from the hardcoded users (config/users.js),
 * as in the private listings of FE-20.
 */
export function VotesProvider({ children }) {
  const apiKey = useSyncExternalStore(onActiveApiKeyChange, getActiveApiKey)
  const userId = findUserByApiKey(apiKey)?.userId ?? null

  const [requested, setRequested] = useState(false)
  // Last load: { userId, status: 'ready'|'error', submissions: Set, comments: Set }
  const [store, setStore] = useState(null)

  const request = useCallback(() => setRequested(true), [])

  useEffect(() => {
    if (!requested || userId == null) return undefined
    const controller = new AbortController()
    const { signal } = controller

    // `.catch` (and not the second argument of `.then`) so that it also catches a failure while
    // reading the answer, e.g. a body that is not a list: that also ends in the 'error' state.
    Promise.all([users.listUpvotedSubmissions(userId, { signal }), users.listUpvotedComments(userId, { signal })])
      .then(([submissions, comments]) => {
        if (signal.aborted) return
        setStore({
          userId,
          status: 'ready',
          submissions: new Set(submissions.map((item) => String(item.id))),
          comments: new Set(comments.map((item) => String(item.id))),
        })
      })
      .catch((error) => {
        if (signal.aborted || error?.name === 'AbortError') return
        // Without the list the arrows still work: a repeated vote is answered with a 409 (see useVote).
        setStore({ userId, status: 'error', ...EMPTY })
      })

    return () => controller.abort()
  }, [requested, userId])

  const current = store?.userId === userId ? store : null
  const status = userId == null ? 'no-user' : (current?.status ?? 'loading')

  const isVoted = useCallback(
    (kind, id) => Boolean(current?.[kind === 'submission' ? 'submissions' : 'comments'].has(String(id))),
    [current],
  )

  const setVoted = useCallback(
    (kind, id, voted) =>
      setStore((previous) => {
        if (!previous || previous.userId !== userId) return previous
        const field = kind === 'submission' ? 'submissions' : 'comments'
        const ids = new Set(previous[field])
        if (voted) ids.add(String(id))
        else ids.delete(String(id))
        return { ...previous, [field]: ids }
      }),
    [userId],
  )

  const value = useMemo(
    () => ({ userId, status, isVoted, setVoted, request }),
    [userId, status, isVoted, setVoted, request],
  )

  return <VotesContext.Provider value={value}>{children}</VotesContext.Provider>
}
