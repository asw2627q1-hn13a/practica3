import { useEffect, useState } from 'react'
import '../styles/Submissions.css'
import { submissions as submissionsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import SubmissionList from '../components/SubmissionList.jsx'
import HideButton from '../components/HideButton.jsx'
import FavoriteButton from '../components/FavoriteButton.jsx'
import { useFavorites } from '../features/favorites/useFavorites.js'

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
  // Called before any return below: hooks must not depend on the loading state.
  const favs = useFavorites('submission')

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

  // Hiding a submission takes it out of this listing (FE-18), without fetching again.
  // Guarded like usePrivateList.remove: `r` is null while a retry is loading, and
  // an error result has no items.
  function removeItem(id) {
    setResult((r) => (r && r.items ? { ...r, items: r.items.filter((i) => i.id !== id) } : r))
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
        <SubmissionList
          submissions={current.items}
          renderActions={(s) => (
            <>
              <HideButton submissionId={s.id} onChange={() => removeItem(s.id)} />
              {favs.status === 'ready' && (
                <>
                  {' · '}
                  <FavoriteButton
                    kind="submission"
                    id={s.id}
                    favorited={favs.isFavorite(s.id)}
                    onChange={(value) => favs.setFavorite(s.id, value)}
                  />
                </>
              )}
            </>
          )}
        />
      )}
    </section>
  )
}
