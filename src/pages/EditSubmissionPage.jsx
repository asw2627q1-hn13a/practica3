import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { submissions as submissionsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import SubmissionForm from '../components/SubmissionForm.jsx'
import { paths } from '../routes.js'
import { useIsActiveUser } from '../utils/useIsActiveUser.js'

/**
 * Edit page of a submission (FE-10): /submissions/:id/edit
 *
 * Loads the submission and, if the active user is its author, shows the
 * shared SubmissionForm filled in with its title, url and text. Saving sends
 * PUT /submissions/{id} with the three fields (a blank url turns it into an
 * "ask", as on the Rails web app) and goes back to the submission's page.
 * Anybody else sees a message instead of the form, and no edit request is
 * ever sent.
 */
export default function EditSubmissionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState(null) // { id, submission } | { id, error }
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    submissionsApi
      .getById(id, { signal: controller.signal })
      .then((submission) => setResult({ id, submission }))
      .catch((error) => {
        if (error?.name !== 'AbortError') setResult({ id, error })
      })

    return () => controller.abort()
  }, [id, reloadKey])

  const current = result?.id === id ? result : null
  const isOwner = useIsActiveUser(current?.submission?.user?.id)

  if (!current) {
    return (
      <p className="muted" role="status">
        Carregant…
      </p>
    )
  }

  if (current.error) {
    return current.error.status === 404 ? (
      <p className="muted">Aquesta submission no existeix.</p>
    ) : (
      <ErrorMessage
        error={current.error}
        onRetry={() => {
          setResult(null)
          setReloadKey((key) => key + 1)
        }}
      />
    )
  }

  const { submission } = current

  if (!isOwner) {
    return (
      <section className="submit-page">
        <h1 className="page-title">edita la submission</h1>
        <p role="alert">Només pots editar les teves submissions.</p>
        <Link to={paths.submission(submission.id)}>Torna a la submission</Link>
      </section>
    )
  }

  return (
    <section className="submit-page">
      <h1 className="page-title">edita la submission</h1>
      <SubmissionForm
        initialValues={submission}
        submitLabel="desa"
        onSubmit={(data) => submissionsApi.update(submission.id, data)}
        onSaved={() => navigate(paths.submission(submission.id))}
        cancelTo={paths.submission(submission.id)}
      />
    </section>
  )
}
