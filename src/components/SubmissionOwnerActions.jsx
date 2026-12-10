import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import '../styles/SubmissionOwnerActions.css'
import { submissions as submissionsApi } from '../api'
import { paths } from '../routes.js'
import { useIsActiveUser } from '../utils/useIsActiveUser.js'
import ErrorMessage from './ErrorMessage.jsx'

/**
 * "edita | esborra" of a submission, only for its author (FE-10).
 *
 * "edita" opens /submissions/:id/edit. "esborra" asks for confirmation
 * (its comments are deleted too), deletes it and goes to the newest listing.
 * For anybody else it renders nothing.
 *
 * @param {{submission: {id: number, user?: {id: number}}}} props
 */
export default function SubmissionOwnerActions({ submission }) {
  const navigate = useNavigate()
  const isOwner = useIsActiveUser(submission.user?.id)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  if (!isOwner) return null

  async function remove() {
    if (deleting) return
    if (!window.confirm('Segur que vols esborrar aquesta submission? També se n’esborraran els comentaris.')) return

    setDeleting(true)
    setError(null)
    try {
      await submissionsApi.remove(submission.id)
      navigate(paths.newest)
    } catch (caught) {
      setError(caught)
      setDeleting(false)
    }
  }

  return (
    <div className="submission-owner-actions">
      <p className="submission-owner-actions__links muted">
        <Link to={paths.editSubmission(submission.id)}>edita</Link>
        {' | '}
        <button type="button" onClick={remove} disabled={deleting}>
          {deleting ? 'esborrant…' : 'esborra'}
        </button>
      </p>
      <ErrorMessage error={error} />
    </div>
  )
}
