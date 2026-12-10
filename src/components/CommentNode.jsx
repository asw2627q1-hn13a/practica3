import { useState } from 'react'
import { Link } from 'react-router'
import { useVote } from '../features/votes/useVote.js'
import { VoteButton, VoteError } from '../features/votes/VoteButton.jsx'
import { paths } from '../routes.js'
import { plural } from '../utils/plural.js'
import { relativeTime } from '../utils/relativeTime.js'
import CommentForm from './CommentForm.jsx'

/**
 * One comment and, recursively, its replies (FE-08). The API returns the comment
 * tree with each comment's `replies` array, so rendering is recursive. The author
 * links to its profile and the date to the comment's own page (FE-13).
 *
 * With `onReply(commentId, body)` (FE-11), every comment has a "respon" button
 * that opens a reply form under it; the form closes when the reply is sent.
 *
 * FE-16: other users' comments have a vote arrow and show their points.
 *
 * @param {{comment: object, onReply?: (commentId: number, body: string) => Promise<unknown>}} props
 */
export default function CommentNode({ comment, onReply }) {
  const { id, body, user, created_at, replies } = comment
  const vote = useVote('comment', comment)
  const [replying, setReplying] = useState(false)

  async function sendReply(text) {
    await onReply(id, text)
    setReplying(false)
  }

  return (
    <li className="comment">
      <p className="comment__meta muted">
        <VoteButton vote={vote} />
        {user && (
          <Link className="comment__author" to={paths.user(user.id)}>
            {user.username}
          </Link>
        )}{' '}
        {typeof vote.points === 'number' && (
          <>
            <span className="comment__points">{plural(vote.points, 'punt', 'punts')}</span>{' '}
          </>
        )}
        <Link className="comment__time" to={paths.comment(id)}>
          <time dateTime={created_at}>{relativeTime(created_at)}</time>
        </Link>
      </p>
      <VoteError vote={vote} />
      <div className="comment__body">{body}</div>
      {onReply && !replying && (
        <button type="button" className="comment__reply" onClick={() => setReplying(true)}>
          respon
        </button>
      )}
      {onReply && replying && (
        <CommentForm
          label={`Resposta a ${user?.username ?? 'aquest comentari'}`}
          submitLabel="respon"
          onSubmit={sendReply}
          onCancel={() => setReplying(false)}
          autoFocus
        />
      )}
      {Array.isArray(replies) && replies.length > 0 && (
        <ul className="comment__replies">
          {replies.map((reply) => (
            <CommentNode key={reply.id} comment={reply} onReply={onReply} />
          ))}
        </ul>
      )}
    </li>
  )
}
