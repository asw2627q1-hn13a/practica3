import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import '../styles/SubmissionDetail.css'
import { comments as commentsApi, submissions as submissionsApi } from '../api'
import CommentForm from '../components/CommentForm.jsx'
import CommentTree from '../components/CommentTree.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import HideButton from '../components/HideButton.jsx'
import SubmissionHeader from '../components/SubmissionHeader.jsx'
import { useFavorites } from '../features/favorites/useFavorites.js'
import { useIsHidden } from '../features/privateLists/useIsHidden.js'

/**
 * Submission detail page with its full comment tree (FE-08).
 *
 * Route /submissions/:id; the id comes from the URL (FE-04 routing). Data comes
 * from the service layer (FE-02): getById returns the submission plus its comment
 * tree. Shows loading, error (with retry) states.
 *
 * The loading state is derived from the id (the result is tagged with the id it
 * belongs to), so the effect only sets state inside its async callbacks — there
 * is no synchronous set-state in the effect body when the route changes.
 *
 * FE-11: a form under the submission adds a comment, and every comment of the
 * tree can be replied to. After either, the submission is loaded again so the
 * tree and the comments count are the ones of the API; the old tree stays on
 * screen until the new one arrives.
 *
 * FE-18: the header has "amaga" / "mostra". Its state comes from useIsHidden, and
 * the button is only shown when that state is known (see the hook).
 *
 * FE-17: the header and every comment have "afegeix a preferits" / "treu de
 * preferits". Their state comes from useFavorites, and the buttons are only shown
 * when that state is known.
 */
export default function SubmissionDetailPage() {
  const { id } = useParams()
  // Called before any return below: hooks must not depend on the loading state.
  const hiddenState = useIsHidden(id)
  // FE-17: favorits de l'usuari actiu (la llista es llegeix una vegada).
  const favState = useFavorites('submission')
  // FE-17: favorits dels comentaris. Són independents de `reload`: no es tornen a llegir.
  const commentFavs = useFavorites('comment')
  // Result of the last finished request: { id, submission } or { id, error }.
  const [result, setResult] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    submissionsApi
      .getById(id, { signal: controller.signal })
      .then((submission) => {
        if (active) setResult({ id, submission })
      })
      .catch((error) => {
        if (!active || error?.name === 'AbortError') return
        setResult({ id, error })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, reloadKey])

  function retry() {
    setResult(null)
    setReloadKey((key) => key + 1)
  }

  // Reload without going back to "Carregant…": the current tree stays visible.
  const reload = () => setReloadKey((key) => key + 1)

  async function addComment(body) {
    await commentsApi.addToSubmission(id, body)
    reload()
  }

  async function addReply(commentId, body) {
    await commentsApi.reply(commentId, body)
    reload()
  }

  // FE-12: the author of a comment can edit or delete it (see CommentNode).
  async function editComment(commentId, body) {
    await commentsApi.update(commentId, body)
    reload()
  }

  async function deleteComment(commentId) {
    await commentsApi.remove(commentId)
    reload()
  }

  const current = result?.id === id ? result : null

  if (!current) {
    return (
      <p className="submission-detail__state muted" role="status">
        Carregant…
      </p>
    )
  }

  if (current.error) {
    return <ErrorMessage error={current.error} onRetry={retry} />
  }

  const { submission } = current
  const hideShown = hiddenState.status === 'ready'
  const favShown = favState.status === 'ready'
  // Sense cap botó, `null`: la capçalera no mostra cap separador.
  const actions =
    hideShown || favShown ? (
      <>
        {hideShown && (
          <HideButton submissionId={submission.id} hidden={hiddenState.hidden} onChange={hiddenState.setHidden} />
        )}
        {hideShown && favShown && ' · '}
        {favShown && (
          <FavoriteButton
            kind="submission"
            id={submission.id}
            favorited={favState.isFavorite(submission.id)}
            onChange={(value) => favState.setFavorite(submission.id, value)}
          />
        )}
      </>
    ) : null

  return (
    <article className="submission-detail">
      <SubmissionHeader submission={submission} actions={actions} />
      <CommentForm label="Comentari nou" submitLabel="afegeix un comentari" onSubmit={addComment} />
      <section className="submission-detail__comments" aria-label="Comentaris">
        <CommentTree
          comments={submission.comments}
          onReply={addReply}
          onEdit={editComment}
          onDelete={deleteComment}
          renderActions={
            commentFavs.status === 'ready'
              ? (comment) => (
                  <FavoriteButton
                    kind="comment"
                    id={comment.id}
                    favorited={commentFavs.isFavorite(comment.id)}
                    onChange={(value) => commentFavs.setFavorite(comment.id, value)}
                  />
                )
              : undefined
          }
        />
      </section>
    </article>
  )
}
