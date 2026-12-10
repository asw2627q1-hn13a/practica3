import { useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { getActiveApiKey, onActiveApiKeyChange, submissions as submissionsApi } from '../api'
import SubmissionForm from '../components/SubmissionForm.jsx'
import { paths } from '../routes.js'

/**
 * Submit page (FE-09): creates a submission as the active user, with the
 * shared SubmissionForm. When it is created, it goes to the newest listing,
 * where it is the first one (as the Rails web app does).
 */
export default function SubmitPage() {
  const navigate = useNavigate()
  const apiKey = useSyncExternalStore(onActiveApiKeyChange, getActiveApiKey)

  return (
    <section className="submit-page">
      <h1 className="page-title">submit</h1>

      {!apiKey && (
        <p className="muted" role="status">
          Tria un usuari a la barra de dalt per poder enviar.
        </p>
      )}

      <SubmissionForm submitLabel="envia" onSubmit={submissionsApi.create} onSaved={() => navigate(paths.newest)} />
    </section>
  )
}
