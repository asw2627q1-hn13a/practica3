import { Link } from 'react-router'
import { paths } from '../../routes.js'
import { relativeTime } from '../../utils/relativeTime.js'

/**
 * One comment of a flat listing (FE-20 upvoted comments): who wrote it, when,
 * on which submission (`submission` only comes in the flat listings) and the text.
 */
export default function CommentRow({ comment }) {
  const { id, body, user, submission, created_at: createdAt } = comment

  return (
    <li className="comment-row">
      <p className="comment-row__meta">
        <Link to={paths.user(user.id)}>{user.username}</Link>{' '}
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
      <p className="comment-row__body">{body}</p>
    </li>
  )
}
