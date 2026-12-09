import { useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router'
import '../styles/Profile.css'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import UserActivity from '../components/UserActivity.jsx'
import { paths } from '../routes.js'
import { useApiData } from '../utils/useApiData.js'

/** "2026-12-07T10:00:00Z" -> "2026-12-07" (same format as the profile of the Rails web). */
const day = (iso) => (iso ? String(iso).slice(0, 10) : '')

/**
 * Profile of a user (FE-19): /users/:id
 *
 * Same data as the profile of the Rails web: banner, avatar, user, created,
 * karma and about, and below it the user's activity (submissions, comments
 * and favorites). The API only sends the `email` to the user themself, so
 * that is how the page knows it is the active user's own profile: then it
 * also shows the links to edit it and to the private listings. The profile is
 * loaded again when another user is chosen in the selector.
 */
export default function ProfilePage() {
  const { id } = useParams()
  const apiKey = useSyncExternalStore(onActiveApiKeyChange, getActiveApiKey)
  const { data: user, error, loading, retry } = useApiData((signal) => users.getById(id, { signal }), [id, apiKey])

  if (loading) {
    return (
      <p className="muted" role="status">
        Carregant…
      </p>
    )
  }
  if (error) {
    return error.status === 404 ? (
      <p className="muted">Aquest usuari no existeix.</p>
    ) : (
      <ErrorMessage error={error} onRetry={retry} />
    )
  }

  const isOwnProfile = 'email' in user

  return (
    <article className="profile-page">
      <header className="profile-page__images">
        <img className="profile-page__banner" src={user.banner_url} alt={`banner de ${user.username}`} />
        <img className="profile-page__avatar" src={user.avatar_url} alt={`avatar de ${user.username}`} />
      </header>

      <h1 className="page-title">{user.username}</h1>

      <dl className="profile-page__fields">
        <dt>usuari:</dt>
        <dd>{user.username}</dd>
        <dt>creat:</dt>
        <dd>{day(user.created_at)}</dd>
        <dt>karma:</dt>
        <dd>{user.karma ?? 0}</dd>
        <dt>sobre mi:</dt>
        <dd className="profile-page__about">{user.about}</dd>
        {isOwnProfile && (
          <>
            <dt>correu:</dt>
            <dd>{user.email}</dd>
          </>
        )}
      </dl>

      {isOwnProfile && (
        <p className="profile-page__own-links">
          <Link to={paths.editUser(user.id)}>edita el perfil</Link> | <Link to={paths.hidden}>amagades</Link> |{' '}
          <Link to={paths.upvoted}>votades</Link>
        </p>
      )}

      <UserActivity userId={user.id} />
    </article>
  )
}
