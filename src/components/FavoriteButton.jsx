import { useState } from 'react'
import { favorites } from '../api'
import '../styles/FavoriteButton.css'

// Crides de l'API segons el tipus d'element.
const API = {
  submission: { favorite: favorites.favoriteSubmission, unfavorite: favorites.unfavoriteSubmission },
  comment: { favorite: favorites.favoriteComment, unfavorite: favorites.unfavoriteComment },
}

/**
 * Crida l'API i ignora només l'estat que vol dir «ja és així»: 409 en marcar (ja era
 * favorit) i 404 en desmarcar (no era als favorits). Qualsevol altre error es llença.
 */
async function callIgnoring(request, id, alreadyStatus) {
  try {
    await request(id)
  } catch (err) {
    if (err.status !== alreadyStatus) throw err
  }
}

/**
 * Botó «afegeix a preferits» / «treu de preferits» per a una submission o un comentari
 * (FE-17). Només parla amb l'API i avisa el pare del nou estat amb `onChange(nouEstat)`.
 *
 * El 409 en marcar i el 404 en desmarcar es tracten com a èxit (l'estat ja és el
 * que es demana). Els altres errors es mostren com a text inline, com a `HideButton`,
 * perquè el botó va dins d'un <p> (la línia de metadades).
 *
 * @param {{kind: 'submission'|'comment', id: number, favorited?: boolean, onChange: (newFavorited: boolean) => void}} props
 */
export default function FavoriteButton({ kind, id, favorited = false, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleClick() {
    setBusy(true)
    setError(null)
    const api = API[kind]
    try {
      if (favorited) {
        await callIgnoring(api.unfavorite, id, 404)
        onChange(false)
      } else {
        await callIgnoring(api.favorite, id, 409)
        onChange(true)
      }
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="favorite-button" onClick={handleClick} disabled={busy}>
        {favorited ? 'treu de preferits' : 'afegeix a preferits'}
      </button>
      {error && (
        <span role="alert" className="favorite-button__error">
          {error.message || 'Alguna cosa ha fallat.'}
        </span>
      )}
    </>
  )
}
