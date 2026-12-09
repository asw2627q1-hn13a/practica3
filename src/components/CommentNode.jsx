import { Link } from 'react-router'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'

/**
 * One comment and, recursively, its replies (FE-08). The API returns the comment
 * tree with each comment's `replies` array, so rendering is recursive. The author
 * links to its profile and the date to the comment's own page (FE-13).
 *
 * @param {{comment: object}} props
 */
export default function CommentNode({ comment }) {
  const { id, body, user, created_at, replies } = comment

  return (
    <li className="comment">
      <p className="comment__meta muted">
        {user && (
          <Link className="comment__author" to={paths.user(user.id)}>
            {user.username}
          </Link>
        )}{' '}
        <Link className="comment__time" to={paths.comment(id)}>
          <time dateTime={created_at}>{relativeTime(created_at)}</time>
        </Link>
      </p>
      <div className="comment__body">{body}</div>
      {Array.isArray(replies) && replies.length > 0 && (
        <ul className="comment__replies">
          {replies.map((reply) => (
            <CommentNode key={reply.id} comment={reply} />
          ))}
        </ul>
      )}
    </li>
  )
}
