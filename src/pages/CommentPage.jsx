import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import '../styles/CommentPage.css'
import { comments as commentsApi } from '../api'
import CommentNode from '../components/CommentNode.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { paths } from '../routes.js'

/**
 * Comment detail page (FE-13): one comment with its whole subtree of replies.
 * Route /comments/:id; the id comes from the URL (FE-04 routing). Data comes from
 * the service layer: comments.getById returns the comment with nested `replies`
 * and, on the root, the `submission` it belongs to (id + title) for a back-link.
 *
 * State set only inside the async callbacks and the retry handler, so the effect
 * has no synchronous set-state (avoids the set-state-in-effect lint warning).
 */
export default function CommentPage() {
  const { id } = useParams()
  // Result of the last finished request, tagged with the id it belongs to. While
  // it does not match the current id (the route just changed) we are loading, so
  // the previous comment is never shown. No synchronous set-state in the effect.
  const [result, setResult] = useState(null) // { id, comment } | { id, error }
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    commentsApi
      .getById(id, { signal: controller.signal })
      .then((comment) => {
        if (active) setResult({ id, comment })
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

  const current = result?.id === id ? result : null

  let body
  if (!current) {
    body = (
      <p className="comment-page__state muted" role="status">
        Carregant…
      </p>
    )
  } else if (current.error) {
    body = <ErrorMessage error={current.error} onRetry={retry} />
  } else {
    const { comment } = current
    body = (
      <>
        {comment.submission && (
          <p className="comment-page__context muted">
            a <Link to={paths.submission(comment.submission.id)}>{comment.submission.title}</Link>
          </p>
        )}
        <ul className="comment-list">
          <CommentNode comment={comment} />
        </ul>
      </>
    )
  }

  return (
    <article className="comment-page">
      <h1 className="page-title">comment</h1>
      {body}
    </article>
  )
}
