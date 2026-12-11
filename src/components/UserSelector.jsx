import { useEffect, useState } from 'react'
import '../styles/UserSelector.css'
import { getActiveApiKey, onActiveApiKeyChange, setActiveApiKey } from '../api'
import { DEFAULT_USER, findUserByApiKey, USERS } from '../config/users.js'

/**
 * User selector (FE-03). The application has no login: the person picks one of
 * the hardcoded users and, from then on, every API request is made on their
 * behalf (the service layer sends their api-key in the X-API-KEY header).
 *
 * On first load, when no user has been chosen yet, the default user is selected
 * automatically so the client always talks to the API as someone. The choice is
 * persisted by the service layer (localStorage), so it survives a reload.
 */
export default function UserSelector() {
  const [activeKey, setActiveKey] = useState(() => getActiveApiKey())

  useEffect(() => {
    // Stay in sync if the active user changes anywhere (another component, tab...).
    const unsubscribe = onActiveApiKeyChange(setActiveKey)
    // First visit: nobody chosen yet -> select the default user.
    if (!getActiveApiKey()) setActiveApiKey(DEFAULT_USER.apiKey)
    return unsubscribe
  }, [])

  const selectedUser = findUserByApiKey(activeKey)

  function handleChange(event) {
    const user = USERS.find((candidate) => candidate.id === event.target.value)
    if (user) setActiveApiKey(user.apiKey)
  }

  return (
    <div className="user-selector">
      <label className="user-selector__label" htmlFor="user-selector">
        Usuari
      </label>
      <select
        id="user-selector"
        className="user-selector__select"
        value={selectedUser?.id ?? ''}
        onChange={handleChange}
      >
        {!selectedUser && (
          <option value="" disabled>
            Tria un usuari…
          </option>
        )}
        {USERS.map((user) => (
          <option key={user.id} value={user.id}>
            {user.label}
          </option>
        ))}
      </select>
    </div>
  )
}
