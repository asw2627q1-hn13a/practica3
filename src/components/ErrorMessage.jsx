import '../styles/ErrorMessage.css'
import { fieldErrorMessages } from '../api'

/**
 * Shows an error in a readable way. Accepts an ApiError (from the service
 * layer), any Error or a plain string. If `onRetry` is given, a retry button is shown.
 */
export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null

  const message = typeof error === 'string' ? error : error.message || 'Alguna cosa ha fallat.'
  const fieldErrors = typeof error === 'string' ? [] : fieldErrorMessages(error)

  return (
    <div className="error-message" role="alert">
      <p className="error-message__text">{message}</p>
      {fieldErrors.length > 0 && (
        <ul className="error-message__fields">
          {fieldErrors.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button type="button" className="error-message__retry" onClick={onRetry}>
          Torna-ho a provar
        </button>
      )}
    </div>
  )
}