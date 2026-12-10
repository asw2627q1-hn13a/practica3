import '../../styles/Votes.css'

/**
 * Vote arrow (FE-16). Takes the result of useVote. Not shown for the user's own
 * content (an empty space keeps the rows aligned) nor when nothing can be voted.
 * Once voted it is orange and a click unvotes.
 *
 * @param {{vote: ReturnType<import('./useVote.js').useVote>}} props
 */
export function VoteButton({ vote }) {
  if (!vote.available) return vote.isOwn ? <span className="vote vote--own" aria-hidden="true" /> : null

  const action = vote.voted ? 'Desvota' : 'Vota'
  const label = vote.subject ? `${action}: ${vote.subject}` : action
  return (
    <button
      type="button"
      className={vote.voted ? 'vote vote--voted' : 'vote'}
      onClick={vote.toggle}
      disabled={vote.pending || vote.loading}
      aria-label={label}
      title={action}
    >
      <span aria-hidden="true">▲</span>
    </button>
  )
}

/** Message of the last vote the API refused (FE-16). Shows nothing when there is no error. */
export function VoteError({ vote }) {
  if (!vote.error) return null
  return (
    <span className="vote-error" role="alert">
      {vote.error.message}
    </span>
  )
}
