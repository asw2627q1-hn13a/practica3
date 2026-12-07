import { relativeTime } from '../../utils/relativeTime.js'

/**
 * One comment and, recursively, its replies (FE-08). The API returns the comment
 * tree with each comment's `replies` array, so rendering is recursive.
 *
 * @param {{comment: object}} props
 */
export default function CommentNode({ comment }) {
  const { body, user, created_at, replies } = comment

  return (
    <li className="comment">
      <p className="comment__meta">
        <span className="comment__author">{user?.username}</span>{' '}
        <time className="comment__time" dateTime={created_at}>
          {relativeTime(created_at)}
        </time>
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
