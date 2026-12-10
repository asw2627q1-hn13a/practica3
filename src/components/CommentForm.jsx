import { useEffect, useRef, useState } from 'react'
import '../styles/CommentForm.css'
import ErrorMessage from './ErrorMessage.jsx'

/**
 * Form with a textarea to write a comment (FE-11): used to comment on a
 * submission, to reply to a comment and to edit one (FE-12, which fills it in
 * with `initialBody`).
 *
 * `onSubmit(body)` does the request and returns its promise. While it runs the
 * button is disabled; if it fails, the error is shown and the text is kept; if
 * it works, the textarea is emptied. A blank text is never sent.
 *
 * @param {{
 *   onSubmit: (body: string) => Promise<unknown>,
 *   submitLabel: string,
 *   label: string,
 *   onCancel?: () => void,
 *   autoFocus?: boolean,
 *   initialBody?: string,
 * }} props
 */
export default function CommentForm({ onSubmit, submitLabel, label, onCancel, autoFocus = false, initialBody = '' }) {
  const [body, setBody] = useState(initialBody)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  // The answer can arrive after the form is gone (e.g. the user left the page).
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (sending) return

    const text = body.trim()
    if (!text) {
      setError('El comentari no pot estar en blanc.')
      return
    }

    setSending(true)
    setError(null)
    try {
      await onSubmit(text)
      if (!mounted.current) return
      setBody('')
    } catch (caught) {
      if (mounted.current) setError(caught)
    } finally {
      if (mounted.current) setSending(false)
    }
  }

  return (
    <form className="comment-form" onSubmit={submit} noValidate>
      <textarea
        aria-label={label}
        name="body"
        rows={4}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        autoFocus={autoFocus}
      />
      <ErrorMessage error={error} />
      <div className="comment-form__actions">
        <button type="submit" disabled={sending}>
          {sending ? 'enviant…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="comment-form__cancel" onClick={onCancel} disabled={sending}>
            cancel·la
          </button>
        )}
      </div>
    </form>
  )
}
