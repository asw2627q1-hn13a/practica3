import { useEffect, useState } from 'react'
import '../styles/Submissions.css'
import { submissions as submissionsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import SubmissionList from '../components/SubmissionList.jsx'

/**
 * Submissions listing page (FE-06): one of news / newest / ask.
 *
 * Which list to show comes from the route (see App.jsx); the navigation between
 * lists is the app shell's (FE-04), so this page has no tabs of its own.
 *
 * The data comes from the service layer (FE-02), which sends the active user's
 * api-key. Shows loading, error (with retry) and empty states.
 */
export default function SubmissionsPage({ list = 'news' }) {
  // Result of the last fetch, tagged with the list it belongs to. If it is for a
  // different list than the current one we are loading (derived, so no
  // synchronous setState inside the effect when the route changes).
  const [result, setResult] = useState(null) // { list, items } | { list, error }
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    submissionsApi
      .list({ list }, { signal: controller.signal })
      .then((items) => {
        if (active) setResult({ list, items })
      })
      .catch((error) => {
        if (!active || error?.name === 'AbortError') return
        setResult({ list, error })
      })

    return () => {
      active = false
      controller.abort() // drop the in-flight request when the list changes or we unmount
    }
  }, [list, reloadKey])

  function retry() {
    setResult(null)
    setReloadKey((key) => key + 1)
  }

  const current = result?.list === list ? result : null

  if (!current) {
    return (
      <section className="submissions">
        <p className="submissions__state" role="status">
          Carregant…
        </p>
      </section>
    )
  }

  return (
    <section className="submissions">
      {current.error ? (
        <ErrorMessage error={current.error} onRetry={retry} />
      ) : current.items.length === 0 ? (
        <p className="submissions__state">No hi ha cap submission en aquest llistat.</p>
      ) : (
        <SubmissionList submissions={current.items} />
      )}
    </section>
  )
}
