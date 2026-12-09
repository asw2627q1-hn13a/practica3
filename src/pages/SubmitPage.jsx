import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router'
import '../styles/Submit.css'
import { getActiveApiKey, onActiveApiKeyChange, submissions as submissionsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { paths } from '../routes.js'

const DUPLICATE_URL_MESSAGE = "Aquesta URL ja s'ha enviat."

/**
 * Submit page (FE-09): creates a submission as the active user.
 *
 * Same form and rules as the Rails web app (practica1):
 *   - the title is required
 *   - with a url it is a "url" submission, with the url blank an "ask"
 *   - the text is optional
 * When it is created, it goes to the newest listing, where it is the first one.
 * A url that is already submitted (409) shows a link to that submission
 * instead of creating a duplicate.
 */
export default function SubmitPage() {
  const navigate = useNavigate()
  const apiKey = useSyncExternalStore(onActiveApiKeyChange, getActiveApiKey)

  const [values, setValues] = useState({ title: '', url: '', text: '' })
  const [error, setError] = useState(null)
  const [existingId, setExistingId] = useState(null)
  const [sending, setSending] = useState(false)

  // The answer can arrive after the user has left the page: then it must not
  // take them to /newest.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const change = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    if (sending) return

    const title = values.title.trim()
    if (!title) {
      setError('El títol no pot estar en blanc.')
      setExistingId(null)
      return
    }

    setSending(true)
    setError(null)
    setExistingId(null)
    try {
      await submissionsApi.create({
        title,
        url: values.url.trim() || null, // blank url -> ask
        text: values.text.trim() || null,
      })
      if (mounted.current) navigate(paths.newest)
    } catch (caught) {
      if (!mounted.current) return
      const duplicateOf = caught?.existingSubmissionId ?? null
      setExistingId(duplicateOf)
      setError(duplicateOf !== null ? DUPLICATE_URL_MESSAGE : caught)
      setSending(false)
    }
  }

  return (
    <section className="submit-page">
      <h1 className="page-title">envia</h1>

      {!apiKey && (
        <p className="muted" role="status">
          Tria un usuari a la barra de dalt per poder enviar.
        </p>
      )}

      <form className="submit-form" onSubmit={submit} noValidate>
        <ErrorMessage error={error} />
        {existingId !== null && (
          <p className="submit-form__existing">
            <Link to={paths.submission(existingId)}>Mira la submission que ja la té</Link>
          </p>
        )}

        <label className="submit-form__field">
          <span>títol</span>
          <input name="title" type="text" value={values.title} onChange={change} autoFocus />
        </label>

        <label className="submit-form__field">
          <span>url</span>
          <input name="url" type="url" value={values.url} onChange={change} inputMode="url" />
        </label>

        <p className="submit-form__or">o</p>

        <label className="submit-form__field">
          <span>text</span>
          <textarea name="text" rows={4} value={values.text} onChange={change} />
        </label>

        <p className="submit-form__hint">
          Deixa la <em>url</em> en blanc per enviar una pregunta (ask); el <em>text</em> és opcional.
        </p>

        <button type="submit" disabled={sending}>
          {sending ? 'enviant…' : 'envia'}
        </button>
      </form>
    </section>
  )
}
