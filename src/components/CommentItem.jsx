import { Link } from 'react-router'
import '../styles/CommentItem.css'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'

/**
 * One comment of a flat listing (FE-14 recent comments or FE-19 profile activity):
 * author, when (links to the comment's page, FE-13), its parent and its text.
 * Unlike CommentNode (FE-08) it has no replies, but it links back to the context
 * the comment belongs to.
 *
 * @param {{comment: object}} props
 */
export default function CommentItem({ comment }) {
  const { id, body, user, submission, parent_id, created_at } = comment
  const submissionHref = submission?.id != null ? paths.submission(submission.id) : null
  const parentHref = parent_id ? paths.comment(parent_id) : submissionHref

  return (
    <li className="comment-item">
      <p className="comment-item__meta muted">
        {user && <Link to={paths.user(user.id)}>{user.username}</Link>}{' '}
        <Link to={paths.comment(id)}>
          <time dateTime={created_at}>{relativeTime(created_at)}</time>
        </Link>
        {submissionHref && (
          <>
            {' · a: '}
            <Link to={submissionHref}>{submission.title}</Link>
          </>
        )}
        {parentHref && (
          <>
            {' · '}
            <Link to={parentHref}>pare</Link>
          </>
        )}
      </p>
      <div className="comment-item__body">{body}</div>
    </li>
  )
}
