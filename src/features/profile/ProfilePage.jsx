import { Link, useParams } from 'react-router'
import '../../styles/Profile.css'
import { users } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { paths } from '../../routes.js'
import { day } from './format.js'
import UserActivity from './UserActivity.jsx'
import useApiData from './useApiData.js'

/**
 * Profile of a user (FE-19): /users/:id
 *
 * Same data as the profile of the Rails web: banner, avatar, user, created,
 * karma and about, and below it the user's activity (submissions, comments
 * and favorites). The API only sends the `email` to the user themself, so
 * that is how the page knows it is the active user's own profile: then it
 * also shows the links to edit it and to the private listings.
 */
export default function ProfilePage() {
  const { id } = useParams()
  const { data: user, error, loading, retry } = useApiData((signal) => users.getById(id, { signal }), [id])

  if (loading) return <p className="profile-page__status">Loading…</p>
  if (error) {
    return error.status === 404 ? (
      <p className="profile-page__status">No such user.</p>
    ) : (
      <ErrorMessage error={error} onRetry={retry} />
    )
  }

  const isOwnProfile = 'email' in user

  return (
    <article className="profile-page">
      <header className="profile-page__images">
        <img className="profile-page__banner" src={user.banner_url} alt={`${user.username}'s banner`} />
        <img className="profile-page__avatar" src={user.avatar_url} alt={`${user.username}'s avatar`} />
      </header>

      <h2 className="profile-page__name">{user.username}</h2>

      <dl className="profile-page__fields">
        <dt>user:</dt>
        <dd>{user.username}</dd>
        <dt>created:</dt>
        <dd>{day(user.created_at)}</dd>
        <dt>karma:</dt>
        <dd>{user.karma ?? 0}</dd>
        <dt>about:</dt>
        <dd className="profile-page__about">{user.about}</dd>
        {isOwnProfile && (
          <>
            <dt>email:</dt>
            <dd>{user.email}</dd>
          </>
        )}
      </dl>

      {isOwnProfile && (
        <p className="profile-page__own-links">
          <Link to={paths.editUser(user.id)}>edit profile</Link> | <Link to={paths.hidden}>hidden</Link> |{' '}
          <Link to={paths.upvoted}>upvoted</Link>
        </p>
      )}

      <UserActivity userId={user.id} />
    </article>
  )
}
