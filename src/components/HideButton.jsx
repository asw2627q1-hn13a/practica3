import { useState } from 'react'
import { hidden as hiddenApi } from '../api'
import '../styles/HideButton.css'

/**
 * Button "amaga" / "mostra" for one submission (FE-18). It only talks to the API
 * and tells the parent the new state through `onChange(newHidden)`; the parent
 * decides what to do with it (for example, remove the row from a list).
 *
 * Amagar on the API answers 409 when the submission was already hidden: that
 * still means "hidden", so it counts as success.
 *
 * @param {{submissionId: number, hidden?: boolean, onChange: (newHidden: boolean) => void}} props
 */
export default function HideButton({ submissionId, hidden = false, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleClick() {
    setBusy(true)
    setError(null)
    try {
      if (hidden) {
        await hiddenApi.unhide(submissionId)
        onChange(false)
      } else {
        await hiddenApi.hide(submissionId)
        onChange(true)
      }
    } catch (err) {
      if (!hidden && err.status === 409) {
        onChange(true)
      } else {
        setError(err)
      }
    } finally {
      setBusy(false)
    }
  }

  // Inline on purpose: this sits inside a <p> (the meta line of a submission), so
  // it must be phrasing content, not the block-level ErrorMessage box.
  return (
    <>
      <button type="button" className="hide-button" onClick={handleClick} disabled={busy}>
        {hidden ? 'mostra' : 'amaga'}
      </button>
      {error && (
        <span role="alert" className="hide-button__error">
          {error.message || 'Alguna cosa ha fallat.'}
        </span>
      )}
    </>
  )
}
