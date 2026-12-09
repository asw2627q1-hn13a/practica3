import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import '../styles/SubmissionDetail.css'
import { submissions as submissionsApi } from '../api'
import CommentTree from '../components/CommentTree.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import SubmissionHeader from '../components/SubmissionHeader.jsx'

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
 */
export default function SubmissionDetailPage() {
  const { id } = useParams()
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
  return (
    <article className="submission-detail">
      <SubmissionHeader submission={submission} />
      <section className="submission-detail__comments" aria-label="Comentaris">
        <CommentTree comments={submission.comments} />
      </section>
    </article>
  )
}
