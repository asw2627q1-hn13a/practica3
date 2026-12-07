import { useEffect, useState } from 'react'
import '../../styles/SubmissionDetail.css'
import { submissions as submissionsApi } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import CommentTree from './CommentTree.jsx'
import SubmissionHeader from './SubmissionHeader.jsx'

/**
 * Submission detail page with its full comment tree (FE-08).
 *
 * Self-contained: it receives the submission `id` as a prop, since routing is
 * FE-04. When FE-04 lands, the /submissions/:id route will render this with the
 * id from the URL. Data comes from the service layer (FE-02): getById returns the
 * submission plus its comment tree. Shows loading, error (with retry) states.
 *
 * @param {{id: number|string}} props
 */
export default function SubmissionDetailPage({ id }) {
  const [submission, setSubmission] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    submissionsApi
      .getById(id, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        setSubmission(data)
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

  if (status === 'loading') {
    return (
      <p className="submission-detail__state" role="status">
        Carregant…
      </p>
    )
  }

  if (status === 'error') {
    return <ErrorMessage error={error} onRetry={retry} />
  }

  return (
    <article className="submission-detail">
      <SubmissionHeader submission={submission} />
      <section className="submission-detail__comments" aria-label="Comentaris">
        <CommentTree comments={submission.comments} />
      </section>
    </article>
  )
}
