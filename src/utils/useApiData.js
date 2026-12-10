import { useEffect, useRef, useState } from 'react'

/**
 * Loads data from the service layer and keeps track of its state.
 *
 *   const { data, error, loading, retry } = useApiData((signal) => users.getById(id, { signal }), [id])
 *
 * `load` receives an AbortSignal: when the deps change (or the component goes
 * away) the previous request is cancelled, so an old answer never replaces a
 * newer one.
 *
 * `retry()` goes back to "loading" (the data disappears). `reload()` loads again
 * in the background: the current data stays on screen until the new one arrives
 * (useful after the user changes something, e.g. replies to a comment). If that
 * background load fails, the data is kept and `error` is set too, so the page can
 * show both (and call `reload()` again as its retry).
 */
export function useApiData(load, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [attempt, setAttempt] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [lastKey, setLastKey] = useState(null)
  // True from reload() until that request ends (a ref: it must not cause a render).
  const silentReload = useRef(false)

  // New deps or a retry: back to "loading" during render, not in the effect.
  const key = JSON.stringify([...deps, attempt])
  if (key !== lastKey) {
    setLastKey(key)
    setState({ data: null, error: null, loading: true })
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const silent = silentReload.current
    load(signal).then(
      (data) => {
        if (signal.aborted) return
        silentReload.current = false
        setState({ data, error: null, loading: false })
      },
      (error) => {
        if (signal.aborted) return
        silentReload.current = false
        // A failed background reload keeps what is on screen.
        setState((previous) => ({ data: silent ? previous.data : null, error, loading: false }))
      },
    )
    return () => controller.abort()
    // `load` is a new function on every render; the deps say when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, refresh])

  return {
    ...state,
    retry: () => setAttempt((n) => n + 1),
    reload: () => {
      silentReload.current = true
      setRefresh((n) => n + 1)
    },
  }
}
