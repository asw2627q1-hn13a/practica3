import { Link } from 'react-router'
import { paths } from '../../routes.js'
import { plural } from '../../utils/plural.js'
import { relativeTime } from '../../utils/relativeTime.js'
import { useVote } from '../votes/useVote.js'
import { VoteButton, VoteError } from '../votes/VoteButton.jsx'

/**
 * One comment of a flat listing (FE-20 upvoted comments): who wrote it, when,
 * on which submission (`submission` only comes in the flat listings) and the text.
 *
 * An optional `actions` node (FE-17, for example a favorite button) is shown at the
 * end of the meta line. This component does not know what the actions do.
 *
 * `onVoteChange(voted)` is called when the API accepts a vote or an unvote of the comment.
 */
export default function CommentRow({ comment, actions, onVoteChange }) {
  const { id, body, user, submission, created_at: createdAt } = comment
  const vote = useVote('comment', comment, { onChange: onVoteChange })

  return (
    <li className="comment-row">
      <p className="comment-row__meta">
        <VoteButton vote={vote} />
        <Link to={paths.user(user.id)}>{user.username}</Link>{' '}
        {typeof vote.points === 'number' && `${plural(vote.points, 'punt', 'punts')} `}
        <Link to={paths.comment(id)}>
          <time dateTime={createdAt}>{relativeTime(createdAt)}</time>
        </Link>
        {submission && (
          <>
            {' | sobre: '}
            <Link to={paths.submission(submission.id)}>{submission.title}</Link>
          </>
        )}
        {actions && <>{' · '}{actions}</>}
      </p>
      <VoteError vote={vote} />
      <p className="comment-row__body">{body}</p>
    </li>
  )
}
