import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import '../styles/Submit.css'
import ErrorMessage from './ErrorMessage.jsx'
import { paths } from '../routes.js'

const DUPLICATE_URL_MESSAGE = "Aquesta URL ja s'ha enviat."

const EMPTY = { title: '', url: '', text: '' }

/**
 * Form of a submission: títol, url and text, with the rules of the Rails web
 * app (FE-09 to create it, FE-10 to edit it):
 *   - the title is required (a blank one is never sent)
 *   - with a url it is a "url" submission, with the url blank an "ask"
 *   - the text is optional
 * A url that another submission already has (409) shows a link to it.
 *
 * `onSubmit(data)` does the request and returns its promise; `data` is
 * {title, url, text} trimmed, with blanks as null. When it works, `onSaved`
 * is called with its result, but only if the form is still on screen (the
 * user may have gone to another page while waiting). With `cancelTo`, a
 * "cancel·la" link to that path is shown next to the button.
 *
 * @param {{
 *   initialValues?: {title?: string|null, url?: string|null, text?: string|null},
 *   submitLabel: string,
 *   onSubmit: (data: {title: string, url: string|null, text: string|null}) => Promise<unknown>,
 *   onSaved: (result: unknown) => void,
 *   cancelTo?: string,
 * }} props
 */
export default function SubmissionForm({ initialValues, submitLabel, onSubmit, onSaved, cancelTo }) {
  const [values, setValues] = useState(() => ({
    title: initialValues?.title ?? EMPTY.title,
    url: initialValues?.url ?? EMPTY.url,
    text: initialValues?.text ?? EMPTY.text,
  }))
  const [error, setError] = useState(null)
  const [existingId, setExistingId] = useState(null)
  const [sending, setSending] = useState(false)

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
      const result = await onSubmit({
        title,
        url: values.url.trim() || null, // blank url -> ask
        text: values.text.trim() || null,
      })
      if (mounted.current) onSaved(result)
    } catch (caught) {
      if (!mounted.current) return
      const duplicateOf = caught?.existingSubmissionId ?? null
      setExistingId(duplicateOf)
      setError(duplicateOf !== null ? DUPLICATE_URL_MESSAGE : caught)
      setSending(false)
    }
  }

  return (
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

      <div className="submit-form__actions">
        <button type="submit" disabled={sending}>
          {sending ? 'enviant…' : submitLabel}
        </button>
        {cancelTo && <Link to={cancelTo}>cancel·la</Link>}
      </div>
    </form>
  )
}
