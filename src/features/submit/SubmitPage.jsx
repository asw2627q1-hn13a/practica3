import { useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router'
import '../../styles/Submit.css'
import { getActiveApiKey, onActiveApiKeyChange, submissions as submissionsApi } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { paths } from '../../routes.js'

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
  const [sending, setSending] = useState(false)

  const change = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    if (sending) return

    const title = values.title.trim()
    if (!title) {
      setError("Title can't be blank")
      return
    }

    setSending(true)
    setError(null)
    try {
      await submissionsApi.create({
        title,
        url: values.url.trim() || null, // blank url -> ask
        text: values.text.trim() || null,
      })
      navigate(paths.newest)
    } catch (caught) {
      setError(caught)
      setSending(false)
    }
  }

  const existingId = error?.existingSubmissionId ?? null

  return (
    <section className="submit-page">
      <h2 className="submit-page__title">Submit</h2>

      {!apiKey && (
        <p className="submit-page__notice" role="status">
          Choose a user in the top bar to submit.
        </p>
      )}

      <form className="submit-form" onSubmit={submit} noValidate>
        {error && <ErrorMessage error={error} />}
        {existingId !== null && (
          <p className="submit-form__existing">
            <Link to={paths.submission(existingId)}>See the existing submission</Link>
          </p>
        )}

        <label className="submit-form__field">
          <span>title</span>
          <input name="title" type="text" value={values.title} onChange={change} autoFocus />
        </label>

        <label className="submit-form__field">
          <span>url</span>
          <input name="url" type="url" value={values.url} onChange={change} inputMode="url" />
        </label>

        <p className="submit-form__or">or</p>

        <label className="submit-form__field">
          <span>text</span>
          <textarea name="text" rows={4} value={values.text} onChange={change} />
        </label>

        <p className="submit-form__hint">
          Leave <em>url</em> blank to submit a question (ask); the <em>text</em> field is optional.
        </p>

        <button type="submit" disabled={sending}>
          {sending ? 'submitting…' : 'submit'}
        </button>
      </form>
    </section>
  )
}
