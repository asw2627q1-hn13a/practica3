import { useContext, useEffect, useRef, useState } from 'react'
import { votes } from '../../api'
import { VotesContext } from './votesContext.js'

const CALLS = {
  submission: { vote: votes.voteSubmission, unvote: votes.unvoteSubmission },
  comment: { vote: votes.voteComment, unvote: votes.unvoteComment },
}

/**
 * Vote state and action of one submission or comment for the active user (FE-16).
 *
 *   const vote = useVote('submission', submission)
 *   <VoteButton vote={vote} />  {vote.points} punts  <VoteError vote={vote} />
 *
 * - `available`: the arrow is shown. It is not when there is no known active user
 *   or the item is the user's own (an author cannot vote their own content).
 * - `voted`: the user has already voted it (the arrow then does an unvote).
 * - `points`: the points to show. They change at once when voting (+1 / -1) and are
 *   then replaced by the ones the API answers; if the API refuses, they go back.
 * - `error`: the ApiError of the last refused vote (e.g. 409 for a second vote).
 * - `subject`: what the arrow is about (the title, or the author of the comment),
 *   for the accessible name of the arrow.
 *
 * What is local to the arrow (the shown points, `pending` and `error`) belongs to the
 * active user who made the click: when the user is changed in the selector it is dropped,
 * and the answer of a request that was still running for the previous user is ignored.
 *
 * `onChange(voted)` is called when the API has accepted a vote (`true`) or an unvote
 * (`false`), for example so that /upvoted takes the item out of its listing.
 *
 * @param {'submission'|'comment'} kind
 * @param {{id: number|string, points?: number, user?: {id: number|string}}} item
 * @param {{onChange?: (voted: boolean) => void}} [options]
 */
export function useVote(kind, item, { onChange } = {}) {
  const context = useContext(VotesContext)
  const userId = context?.userId ?? null
  // Local state of the arrow, tagged with the user it belongs to (see above):
  // { userId, override: { base, points } | null, pending, error }
  const [local, setLocal] = useState(() => freshState(userId))
  // Set at once (not on the next render, like `pending`) so that a second click in the same tick is ignored.
  const inFlight = useRef(false)
  const activeUser = useRef(userId)

  useEffect(() => {
    activeUser.current = userId
    inFlight.current = false // a request of the previous user must not block the new one
  }, [userId])

  const mine = local.userId === userId ? local : freshState(userId)
  const { override, pending, error } = mine

  const ownerId = item.user?.id
  const isOwn = context != null && ownerId != null && String(ownerId) === String(context.userId)
  const available = context != null && context.userId != null && !isOwn

  const request = context?.request
  useEffect(() => {
    if (available) request()
  }, [available, request])

  const points = override && override.base === item.points ? override.points : item.points
  const voted = available ? context.isVoted(kind, item.id) : false
  const loading = available && context.status === 'loading'
  const subject = kind === 'submission' ? item.title : `comentari de ${item.user?.username ?? 'un usuari'}`

  async function toggle() {
    if (!available || pending || loading || inFlight.current) return
    inFlight.current = true
    const startUser = userId
    // Changes the local state of `startUser`; nothing happens if the user has changed since.
    const patch = (changes) => {
      if (activeUser.current !== startUser) return
      setLocal((previous) => ({ ...(previous.userId === startUser ? previous : freshState(startUser)), ...changes }))
    }
    const wasVoted = voted
    const previous = override
    const expected = (points ?? 0) + (wasVoted ? -1 : 1)

    patch({ pending: true, error: null, override: { base: item.points, points: expected } })
    context.setVoted(kind, item.id, !wasVoted)

    try {
      const call = wasVoted ? CALLS[kind].unvote : CALLS[kind].vote
      const result = await call(item.id)
      patch({ override: { base: item.points, points: typeof result?.points === 'number' ? result.points : expected } })
      if (activeUser.current === startUser) onChange?.(!wasVoted)
    } catch (caught) {
      if (activeUser.current !== startUser) return
      // The list of votes could not be loaded, or is old: some errors tell what the real state is.
      //  - 409 on a vote: it was already voted.
      //  - 404 or 409 on an unvote: it was not voted.
      // Any other error leaves the arrow as it was before the click.
      const { status } = caught ?? {}
      let nowVoted = wasVoted
      if (!wasVoted && status === 409) nowVoted = true
      else if (wasVoted && (status === 404 || status === 409)) nowVoted = false
      patch({ override: previous, error: caught })
      context.setVoted(kind, item.id, nowVoted)
    } finally {
      if (activeUser.current === startUser) {
        inFlight.current = false
        patch({ pending: false })
      }
    }
  }

  return { available, isOwn, voted, loading, pending, points, error, subject, toggle }
}

const freshState = (userId) => ({ userId, override: null, pending: false, error: null })
