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
 * @param {'submission'|'comment'} kind
 * @param {{id: number|string, points?: number, user?: {id: number|string}}} item
 */
export function useVote(kind, item) {
  const context = useContext(VotesContext)
  const [override, setOverride] = useState(null) // { base, points }: shown until the item comes with new points
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  // Set at once (not on the next render, like `pending`) so that a second click in the same tick is ignored.
  const inFlight = useRef(false)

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
    const wasVoted = voted
    const previous = override
    const expected = (points ?? 0) + (wasVoted ? -1 : 1)

    setPending(true)
    setError(null)
    setOverride({ base: item.points, points: expected })
    context.setVoted(kind, item.id, !wasVoted)

    try {
      const call = wasVoted ? CALLS[kind].unvote : CALLS[kind].vote
      const result = await call(item.id)
      setOverride({ base: item.points, points: typeof result?.points === 'number' ? result.points : expected })
    } catch (caught) {
      // The list of votes could not be loaded, or is old: some errors tell what the real state is.
      //  - 409 on a vote: it was already voted.
      //  - 404 or 409 on an unvote: it was not voted.
      // Any other error leaves the arrow as it was before the click.
      const { status } = caught ?? {}
      let nowVoted = wasVoted
      if (!wasVoted && status === 409) nowVoted = true
      else if (wasVoted && (status === 404 || status === 409)) nowVoted = false
      setOverride(previous)
      context.setVoted(kind, item.id, nowVoted)
      setError(caught)
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return { available, isOwn, voted, loading, pending, points, error, subject, toggle }
}
