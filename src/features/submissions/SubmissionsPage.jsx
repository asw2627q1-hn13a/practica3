import { useEffect, useState } from 'react'
import '../../styles/Submissions.css'
import { submissions as submissionsApi } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import SubmissionList from './SubmissionList.jsx'

const LISTS = [
  { key: 'news', label: 'News' },
  { key: 'newest', label: 'Newest' },
  { key: 'ask', label: 'Ask' },
]

/**
 * Submissions listings page (FE-06): news / newest / ask.
 *
 * Self-contained: it owns the active list so it works without the app-wide
 * navigation and routing (FE-04). When FE-04 lands, its routes can render this
 * page (or a fixed list); until then the tabs here switch between the three.
 *
 * The data comes from the service layer (FE-02), which sends the active user's
 * api-key. Shows loading, error (with retry) and empty states.
 */
export default function SubmissionsPage() {
  const [list, setList] = useState('news')
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // The fetch is the only thing in the effect; the 'loading' reset happens in the
  // events that cause a refetch (selectList / retry), to avoid a synchronous
  // setState inside the effect.
  useEffect(() => {
    let active = true
    const controller = new AbortController()

    submissionsApi
      .list({ list }, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        setItems(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        setError(err)
        setStatus('error')
      })

    return () => {
      active = false
      controller.abort() // drop the in-flight request when the list changes or we unmount
    }
  }, [list, reloadKey])

  function selectList(key) {
    if (key === list) return
    setStatus('loading')
    setError(null)
    setList(key)
  }

  function retry() {
    setStatus('loading')
    setError(null)
    setReloadKey((key) => key + 1)
  }

  return (
    <section className="submissions">
      <nav className="submissions__tabs" aria-label="Llistats de submissions">
        {LISTS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`submissions__tab${key === list ? ' is-active' : ''}`}
            aria-current={key === list ? 'page' : undefined}
            onClick={() => selectList(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {status === 'loading' && (
        <p className="submissions__state" role="status">
          Carregant…
        </p>
      )}

      {status === 'error' && <ErrorMessage error={error} onRetry={retry} />}

      {status === 'ready' &&
        (items.length === 0 ? (
          <p className="submissions__state">No hi ha cap submission en aquest llistat.</p>
        ) : (
          <SubmissionList submissions={items} />
        ))}
    </section>
  )
}
