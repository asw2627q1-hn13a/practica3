import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import '../styles/CommentPage.css'
import { comments as commentsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import CommentNode from '../features/comments/CommentNode.jsx'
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
  const [comment, setComment] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    commentsApi
      .getById(id, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        setComment(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        setError(err)
        setStatus('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, reloadKey])

  function retry() {
    setStatus('loading')
    setError(null)
    setReloadKey((key) => key + 1)
  }

  let body
  if (status === 'loading') {
    body = (
      <p className="comment-page__state muted" role="status">
        Carregant…
      </p>
    )
  } else if (status === 'error') {
    body = <ErrorMessage error={error} onRetry={retry} />
  } else {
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
