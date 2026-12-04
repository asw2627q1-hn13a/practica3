// Active user of the client (FE-02 / FE-03).
//
// The API identifies the user by the api-key sent in the X-API-KEY header. The
// service layer reads the key from here on every request, so changing the user
// is just a call to setActiveApiKey(): no component needs to know about it.
// FE-03 (user selector) will be the one calling the setter.

const STORAGE_KEY = 'hn.activeApiKey'

// Fallback when localStorage is not available (private mode, blocked, tests...).
let memoryKey = null
const listeners = new Set()

function readStorage() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null
  } catch {
    return null
  }
}

function writeStorage(key) {
  try {
    if (key === null) globalThis.localStorage?.removeItem(STORAGE_KEY)
    else globalThis.localStorage?.setItem(STORAGE_KEY, key)
  } catch {
    // Ignored: the in-memory copy keeps working.
  }
}

/** Api-key of the active user, or null if none has been chosen yet. */
export function getActiveApiKey() {
  return readStorage() ?? memoryKey
}

/** Sets the active user's api-key (null or '' removes it). Persists across reloads. */
export function setActiveApiKey(key) {
  const value = key ? String(key) : null
  memoryKey = value
  writeStorage(value)
  listeners.forEach((listener) => listener(value))
}

/**
 * Calls `listener(apiKey)` whenever the active api-key changes.
 * Returns the function that cancels the subscription.
 */
export function onActiveApiKeyChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}