import { useEffect, useState } from 'react'
import { getActiveApiKey, onActiveApiKeyChange, users } from '../../api'
import { findUserByApiKey } from '../../config/users.js'

// Qui llegeix la llista de favorits de cada tipus d'element.
const LISTERS = {
  submission: users.listFavoriteSubmissions,
  comment: users.listFavoriteComments,
}

/**
 * Favorits de l'usuari actiu per a un tipus d'element (FE-17).
 *
 * La Submission i el Comment no diuen si són favorits, així que es llegeix la llista
 * completa GET /users/{id}/favorites/submissions (o /comments) una sola vegada i es
 * guarden els ids en un Set. La llista es torna a llegir quan canvia l'usuari actiu.
 *
 * Status:
 *   'no-user'  l'api-key no és de cap usuari hardcodejat: no es fa cap petició.
 *   'loading'  s'està llegint la llista.
 *   'error'    la llista no s'ha pogut llegir (la pàgina segueix mostrant els elements).
 *   'ready'    `isFavorite(id)` ja es pot consultar.
 *
 * `setFavorite(id, value)` canvia el Set després de marcar o desmarcar, perquè el botó
 * es mostri al dia sense tornar a llegir la llista.
 *
 * @param {'submission'|'comment'} kind
 * @returns {{status: 'no-user'|'loading'|'error'|'ready', isFavorite: (id: string|number) => boolean, setFavorite: (id: string|number, value: boolean) => void}}
 */
export function useFavorites(kind) {
  const [apiKey, setApiKey] = useState(() => getActiveApiKey())
  const [result, setResult] = useState(null) // { key, ids: Set<string> } | { key, error }

  useEffect(() => {
    const unsubscribe = onActiveApiKeyChange(setApiKey)
    return () => {
      unsubscribe()
    }
  }, [])

  const userId = findUserByApiKey(apiKey)?.userId
  // Què s'està llegint. Un resultat per a una altra clau o tipus és vell.
  const key = `${apiKey}|${kind}`

  useEffect(() => {
    if (userId == null) return undefined
    const controller = new AbortController()

    LISTERS[kind](userId, { signal: controller.signal })
      .then((items) => {
        const ids = new Set(items.map((item) => String(item.id)))
        setResult({ key, ids })
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        setResult({ key, error })
      })

    return () => controller.abort()
  }, [userId, key, kind])

  const setFavorite = (id, value) =>
    setResult((r) => {
      if (!r || r.key !== key || r.error) return r
      const ids = new Set(r.ids)
      if (value) ids.add(String(id))
      else ids.delete(String(id))
      return { ...r, ids }
    })

  if (userId == null) return { status: 'no-user', isFavorite: () => false, setFavorite }
  const current = result?.key === key ? result : null
  if (!current) return { status: 'loading', isFavorite: () => false, setFavorite }
  if (current.error) return { status: 'error', isFavorite: () => false, setFavorite }
  return { status: 'ready', isFavorite: (id) => current.ids.has(String(id)), setFavorite }
}
