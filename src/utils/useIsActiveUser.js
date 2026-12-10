import { useSyncExternalStore } from 'react'
import { getActiveApiKey, onActiveApiKeyChange } from '../api'
import { findUserByApiKey } from '../config/users.js'

/**
 * Says whether `userId` is the active user (FE-10).
 *
 * The active user is the hardcoded user of the selector whose api-key is
 * active, and its `userId` is its numeric id in the API (see config/users.js,
 * the same id FE-20 uses). It is checked again when another user is chosen in
 * the selector. Unknown keys are never the owner: the actions of the owner are
 * then hidden, and the API would refuse them anyway (403).
 *
 * @param {number|string|null|undefined} userId
 * @returns {boolean}
 */
export function useIsActiveUser(userId) {
  const apiKey = useSyncExternalStore(onActiveApiKeyChange, getActiveApiKey)
  const activeUserId = findUserByApiKey(apiKey)?.userId
  return userId != null && activeUserId != null && String(activeUserId) === String(userId)
}
