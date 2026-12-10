import { Link } from 'react-router'
import { paths } from '../../routes.js'
import { plural } from '../../utils/plural.js'
import { relativeTime } from '../../utils/relativeTime.js'
import { useVote } from '../votes/useVote.js'
import { VoteButton, VoteError } from '../votes/VoteButton.jsx'

/**
 * One comment of a flat listing (FE-20 upvoted comments): who wrote it, when,
 * on which submission (`submission` only comes in the flat listings) and the text.
 */
export default function CommentRow({ comment }) {
  const { id, body, user, submission, created_at: createdAt } = comment
  const vote = useVote('comment', comment)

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
      </p>
      <VoteError vote={vote} />
      <p className="comment-row__body">{body}</p>
    </li>
  )
}
