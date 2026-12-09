import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import '../../styles/EditProfile.css'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { paths } from '../../routes.js'
import { IMAGE_ACCEPT, validateImage } from './imageValidation.js'

/** The two images of a profile, with the text used in buttons and messages. */
const IMAGES = [
  { kind: 'avatar', name: "l'avatar", resetDone: "S'ha restablert l'avatar." },
  { kind: 'banner', name: 'el banner', resetDone: "S'ha restablert el banner." },
]

/**
 * Edit profile page (FE-21): /users/:id/edit
 *
 * Form to edit the own profile: about and email (PUT /users/{id}), a new
 * avatar and/or banner (PUT /users/{id}/images) and the reset of each image
 * to the default one (DELETE /users/{id}/images/{kind}).
 *
 * Only the owner can edit a profile. The API only sends `email` to the owner
 * (same check as the profile page of FE-19), so when it is missing the page
 * says so and does not show the form, and no edit request is ever sent.
 * The profile is loaded again when the active user changes (user selector).
 */
export default function EditProfilePage() {
  const { id } = useParams()
  const [apiKey, setApiKey] = useState(() => getActiveApiKey())
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState(null) // { key, user } | { key, error }

  // Another user chosen in the selector: load the profile again as that user.
  useEffect(() => {
    const unsubscribe = onActiveApiKeyChange(setApiKey)
    return () => {
      unsubscribe()
    }
  }, [])

  // What is being loaded. A result for another key is old, so we show "loading".
  const key = `${id}|${apiKey}|${reloadCount}`

  useEffect(() => {
    const controller = new AbortController()

    users
      .getById(id, { signal: controller.signal })
      .then((user) => setResult({ key, user }))
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setResult({ key, error })
      })

    return () => controller.abort()
  }, [id, key])

  const current = result?.key === key ? result : null

  if (!current) {
    return (
      <p className="edit-profile__status" role="status">
        Carregant…
      </p>
    )
  }

  if (current.error) {
    return current.error.status === 404 ? (
      <p className="edit-profile__status">Aquest usuari no existeix.</p>
    ) : (
      <ErrorMessage error={current.error} onRetry={() => setReloadCount((n) => n + 1)} />
    )
  }

  if (!('email' in current.user)) return <NotYourProfile user={current.user} />

  // key: a new load (other profile or other active user) starts a fresh form.
  return <EditProfileForm key={key} user={current.user} />
}

/** Shown instead of the form when the profile is not the active user's one. */
function NotYourProfile({ user }) {
  return (
    <article className="edit-profile">
      <h1 className="edit-profile__title">usuari: {user.username}</h1>
      <p className="edit-profile__denied" role="alert">
        Només pots editar el teu propi perfil.
      </p>
      <Link to={paths.user(user.id)}>Torna al perfil</Link>
    </article>
  )
}

function EditProfileForm({ user: initialUser }) {
  const [user, setUser] = useState(initialUser) // last profile sent by the API
  const [about, setAbout] = useState(initialUser.about ?? '')
  const [email, setEmail] = useState(initialUser.email ?? '')
  const [files, setFiles] = useState({ avatar: null, banner: null })
  const [fileErrors, setFileErrors] = useState({ avatar: null, banner: null })
  const [fileInputsVersion, setFileInputsVersion] = useState(0) // changing it empties the file inputs
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)

  function handleFileChange(kind, event) {
    const file = event.target.files?.[0] ?? null
    setFiles((previous) => ({ ...previous, [kind]: file }))
    setFileErrors((previous) => ({ ...previous, [kind]: validateImage(file) }))
    setNotice(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    // A chosen file is not valid: nothing is sent until it is changed.
    if (fileErrors.avatar || fileErrors.banner) return

    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      let updated = await users.update(user.id, { about, email })
      setUser(updated)

      if (files.avatar || files.banner) {
        updated = await users.uploadImages(user.id, files)
        setUser(updated)
        setFiles({ avatar: null, banner: null })
        setFileInputsVersion((n) => n + 1)
      }

      // The API trims the values and stores '' as null: show what was saved.
      setAbout(updated.about ?? '')
      setEmail(updated.email ?? '')
      setNotice('Perfil actualitzat.')
    } catch (requestError) {
      // The form keeps what the user typed; the error (with the 422 fields) is shown.
      setError(requestError)
    } finally {
      setBusy(false)
    }
  }

  async function handleReset({ kind, name, resetDone }) {
    if (busy) return
    if (!window.confirm(`Segur que vols restablir ${name} a la imatge per defecte?`)) return

    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      setUser(await users.resetImage(user.id, kind))
      setNotice(resetDone)
    } catch (requestError) {
      setError(requestError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="edit-profile">
      <h1 className="edit-profile__title">usuari: {user.username}</h1>

      <header className="edit-profile__images">
        <img className="edit-profile__banner" src={user.banner_url} alt={`banner de ${user.username}`} />
        <img className="edit-profile__avatar" src={user.avatar_url} alt={`avatar de ${user.username}`} />
      </header>

      {/* noValidate: the API checks the email and its 422 is shown in the form. */}
      <form className="edit-profile__form" onSubmit={handleSubmit} noValidate>
        <label className="edit-profile__field">
          <span>sobre mi:</span>
          <textarea name="about" rows={6} value={about} onChange={(event) => setAbout(event.target.value)} />
        </label>

        <label className="edit-profile__field">
          <span>correu:</span>
          <input type="email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>

        {IMAGES.map((image) => (
          <div className="edit-profile__field" key={image.kind}>
            <label htmlFor={`edit-profile-${image.kind}`}>{image.kind}:</label>
            <div className="edit-profile__image-controls">
              <input
                key={fileInputsVersion}
                id={`edit-profile-${image.kind}`}
                type="file"
                name={image.kind}
                accept={IMAGE_ACCEPT}
                onChange={(event) => handleFileChange(image.kind, event)}
              />
              <button type="button" disabled={busy} onClick={() => handleReset(image)}>
                restableix {image.name}
              </button>
              {fileErrors[image.kind] && <p className="edit-profile__field-error">{fileErrors[image.kind]}</p>}
            </div>
          </div>
        ))}

        <ErrorMessage error={error} />
        {notice && (
          <p className="edit-profile__notice" role="status">
            {notice}
          </p>
        )}

        <div className="edit-profile__actions">
          <button type="submit" disabled={busy}>
            desa
          </button>
          <Link to={paths.user(user.id)}>cancel·la</Link>
        </div>
      </form>
    </article>
  )
}
