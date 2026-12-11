import { useState } from 'react'
import { Link } from 'react-router'
import { useVote } from '../features/votes/useVote.js'
import { VoteButton, VoteError } from '../features/votes/VoteButton.jsx'
import { paths } from '../routes.js'
import { plural } from '../utils/plural.js'
import { relativeTime } from '../utils/relativeTime.js'
import { useIsActiveUser } from '../utils/useIsActiveUser.js'
import CommentForm from './CommentForm.jsx'
import ErrorMessage from './ErrorMessage.jsx'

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
 * With `onEdit(commentId, body)` and `onDelete(commentId)` (FE-12), the author
 * of the comment (the active user, see useIsActiveUser) also sees "edita" and
 * "esborra". "edita" swaps the text for a form filled in with it; "esborra" asks
 * for confirmation first, because its replies are deleted too. Nobody else
 * sees them, and the API would refuse them anyway (403).
 *
 * With `renderActions(comment)` (FE-17), the node it returns is shown in the meta
 * line, after the date (for example a favorite button). It is passed to the replies too.
 *
 * @param {{
 *   comment: object,
 *   onReply?: (commentId: number, body: string) => Promise<unknown>,
 *   onEdit?: (commentId: number, body: string) => Promise<unknown>,
 *   onDelete?: (commentId: number) => Promise<unknown>,
 *   renderActions?: (comment: object) => import('react').ReactNode,
 * }} props
 */
export default function CommentNode({ comment, onReply, onEdit, onDelete, renderActions }) {
  const { id, body, user, created_at, replies } = comment
  const vote = useVote('comment', comment)
  const [open, setOpen] = useState(null) // null | 'reply' | 'edit'
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)
  const isOwner = useIsActiveUser(user?.id)
  const canEdit = isOwner && Boolean(onEdit)
  const canDelete = isOwner && Boolean(onDelete)

  async function sendReply(text) {
    await onReply(id, text)
    setOpen(null)
  }

  async function saveEdit(text) {
    await onEdit(id, text)
    setOpen(null)
  }

  async function remove() {
    if (deleting) return
    if (!window.confirm('Segur que vols esborrar aquest comentari? També se n’esborraran les respostes.')) return

    setDeleting(true)
    setError(null)
    try {
      // On success the page loads the tree again and this comment goes away.
      await onDelete(id)
    } catch (caught) {
      setError(caught)
      setDeleting(false)
    }
  }

  const actions = [
    onReply && (
      <button key="reply" type="button" className="comment__reply" onClick={() => setOpen('reply')}>
        respon
      </button>
    ),
    canEdit && (
      <button key="edit" type="button" onClick={() => setOpen('edit')} disabled={deleting}>
        edita
      </button>
    ),
    canDelete && (
      <button key="delete" type="button" onClick={remove} disabled={deleting}>
        {deleting ? 'esborrant…' : 'esborra'}
      </button>
    ),
  ].filter(Boolean)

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
        {renderActions && <>{' · '}{renderActions(comment)}</>}
      </p>
      <VoteError vote={vote} />
      {open === 'edit' ? (
        <CommentForm
          label="Edita el comentari"
          submitLabel="desa"
          initialBody={body}
          onSubmit={saveEdit}
          onCancel={() => setOpen(null)}
          autoFocus
        />
      ) : (
        <div className="comment__body">{body}</div>
      )}
      {open === null && actions.length > 0 && (
        <p className="comment__actions">
          {actions.map((action, index) => (
            <span key={action.key}>
              {index > 0 && ' | '}
              {action}
            </span>
          ))}
        </p>
      )}
      <ErrorMessage error={error} />
      {open === 'reply' && (
        <CommentForm
          label={`Resposta a ${user?.username ?? 'aquest comentari'}`}
          submitLabel="respon"
          onSubmit={sendReply}
          onCancel={() => setOpen(null)}
          autoFocus
        />
      )}
      {Array.isArray(replies) && replies.length > 0 && (
        <ul className="comment__replies">
          {replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
              renderActions={renderActions}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
