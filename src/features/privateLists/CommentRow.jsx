import { Link } from 'react-router'
import { paths } from '../../routes.js'
import { relativeTime } from '../../utils/relativeTime.js'

/**
 * One comment of a flat listing (FE-20 upvoted comments): who wrote it, when,
 * on which submission (`submission` only comes in the flat listings) and the text.
 *
 * An optional `actions` node (FE-17, for example a favorite button) is shown at the
 * end of the meta line. This component does not know what the actions do.
 */
export default function CommentRow({ comment, actions }) {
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
        {actions && <>{' · '}{actions}</>}
      </p>
      <p className="comment-row__body">{body}</p>
    </li>
  )
}
