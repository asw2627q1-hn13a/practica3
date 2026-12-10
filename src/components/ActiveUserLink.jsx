import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../api'
import ErrorMessage from './ErrorMessage.jsx'
import { findUserByApiKey } from '../config/users.js'
import { paths } from '../routes.js'
import { useApiData } from '../utils/useApiData.js'

function ActiveUserProfileLink({ user }) {
  const { data: profile, error, loading, retry } = useApiData(
    (signal) => users.getById(user.userId, { signal }),
    [user.userId],
  )

  if (loading) {
    return (
      <span className="hn-header__profile-status" role="status">
        Carregant usuari…
      </span>
    )
  }

  if (error) return <ErrorMessage error={error} onRetry={retry} />
  if (!profile?.username) {
    return <ErrorMessage error="El perfil no inclou un nom d’usuari." onRetry={retry} />
  }

  return (
    <Link className="hn-header__profile" to={paths.user(user.userId)}>
      {profile.username}
    </Link>
  )
}

export default function ActiveUserLink() {
  const [activeKey, setActiveKey] = useState(() => getActiveApiKey())

  useEffect(() => {
    const unsubscribe = onActiveApiKeyChange(setActiveKey)
    setActiveKey(getActiveApiKey())
    return unsubscribe
  }, [])

  const activeUser = findUserByApiKey(activeKey)
  if (!activeUser) return null

  return <ActiveUserProfileLink user={activeUser} />
}
