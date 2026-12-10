import { Link } from 'react-router'
import '../styles/CommentItem.css'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'

/**
 * One comment of a flat listing (FE-19: the comments of a profile): author,
 * when (links to the comment's page, FE-13), the submission it belongs to and
 * its text. Unlike CommentNode (FE-08) it has no replies, but it says where the
 * comment is, because it is shown out of its submission.
 *
 * @param {{comment: object}} props
 */
export default function CommentItem({ comment }) {
  const { id, body, user, submission, created_at } = comment

  return (
    <li className="comment-item">
      <p className="comment-item__meta muted">
        {user && <Link to={paths.user(user.id)}>{user.username}</Link>}{' '}
        <Link to={paths.comment(id)}>
          <time dateTime={created_at}>{relativeTime(created_at)}</time>
        </Link>
        {submission && (
          <>
            {' · a: '}
            <Link to={paths.submission(submission.id)}>{submission.title}</Link>
          </>
        )}
      </p>
      <div className="comment-item__body">{body}</div>
    </li>
  )
}
