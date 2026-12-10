import CommentNode from './CommentNode.jsx'

/**
 * The comment tree of a submission (FE-08). Renders the top-level comments; each
 * CommentNode renders its own replies recursively. `onReply` (FE-11), `onEdit`
 * and `onDelete` (FE-12) are passed down to every comment, and so is
 * `renderActions` (FE-17).
 *
 * @param {{
 *   comments: object[],
 *   onReply?: (commentId: number, body: string) => Promise<unknown>,
 *   onEdit?: (commentId: number, body: string) => Promise<unknown>,
 *   onDelete?: (commentId: number) => Promise<unknown>,
 *   renderActions?: (comment: object) => import('react').ReactNode,
 * }} props
 */
export default function CommentTree({ comments, onReply, onEdit, onDelete, renderActions }) {
  if (!comments || comments.length === 0) {
    return <p className="comments__empty muted">Encara no hi ha comentaris.</p>
  }

  return (
    <ul className="comment-list">
      {comments.map((comment) => (
        <CommentNode
          key={comment.id}
          comment={comment}
          onReply={onReply}
          onEdit={onEdit}
          onDelete={onDelete}
          renderActions={renderActions}
        />
      ))}
    </ul>
  )
}
