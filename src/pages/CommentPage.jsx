import { Link, useParams } from 'react-router'
import '../styles/CommentPage.css'
import { comments as commentsApi } from '../api'
import CommentNode from '../components/CommentNode.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import { useFavorites } from '../features/favorites/useFavorites.js'
import { paths } from '../routes.js'
import { useApiData } from '../utils/useApiData.js'

/**
 * Comment detail page (FE-13): one comment with its whole subtree of replies.
 * Route /comments/:id; the id comes from the URL (FE-04 routing). Data comes from
 * the service layer: comments.getById returns the comment with nested `replies`
 * and, on the root, the `submission` it belongs to (id + title) for a back-link.
 *
 * Above the comment: link to its submission and, if it is a reply, to its parent
 * comment. On every comment of the subtree (same as in the submission page):
 * reply (FE-11), edit if the active user is the author (FE-12) and favorite
 * (FE-17). After a reply or an edit the subtree is loaded again in the
 * background, so it stays on screen meanwhile. Deleting is only done from the
 * submission page.
 *
 * A 404 says the comment does not exist, without a retry button (retrying a
 * missing comment is pointless); any other error can be retried. If the reload
 * after a reply or an edit fails, the subtree stays on screen with the error on
 * top: the change was saved, and "Torna-ho a provar" loads the subtree again.
 */
export default function CommentPage() {
  const { id } = useParams()
  const { data: comment, error, loading, retry, reload } = useApiData(
    (signal) => commentsApi.getById(id, { signal }),
    [id],
  )
  // Called before any return: hooks must not depend on the loading state.
  const commentFavs = useFavorites('comment')

  async function addReply(commentId, body) {
    await commentsApi.reply(commentId, body)
    reload()
  }

  async function editComment(commentId, body) {
    await commentsApi.update(commentId, body)
    reload()
  }

  let body
  if (error?.status === 404) {
    body = <p className="comment-page__state muted">Aquest comentari no existeix.</p>
  } else if (error && !comment) {
    body = <ErrorMessage error={error} onRetry={retry} />
  } else if (loading) {
    body = (
      <p className="comment-page__state muted" role="status">
        Carregant…
      </p>
    )
  } else {
    body = (
      <>
        {error && <ErrorMessage error={error} onRetry={reload} />}
        {(comment.submission || comment.parent_id != null) && (
          <p className="comment-page__context muted">
            {comment.submission && (
              <>
                a <Link to={paths.submission(comment.submission.id)}>{comment.submission.title}</Link>
              </>
            )}
            {comment.submission && comment.parent_id != null && ' · '}
            {comment.parent_id != null && <Link to={paths.comment(comment.parent_id)}>pare</Link>}
          </p>
        )}
        <ul className="comment-list">
          <CommentNode
            comment={comment}
            onReply={addReply}
            onEdit={editComment}
            renderActions={
              commentFavs.status === 'ready'
                ? (item) => (
                    <FavoriteButton
                      kind="comment"
                      id={item.id}
                      favorited={commentFavs.isFavorite(item.id)}
                      onChange={(value) => commentFavs.setFavorite(item.id, value)}
                    />
                  )
                : undefined
            }
          />
        </ul>
      </>
    )
  }

  return (
    <article className="comment-page">
      <h1 className="page-title">comentari</h1>
      {body}
    </article>
  )
}
