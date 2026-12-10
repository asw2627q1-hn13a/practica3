import ErrorMessage from '../../components/ErrorMessage.jsx'

/**
 * Shows what a private listing needs besides its items (FE-20): "choose a user",
 * loading, error (with retry) and empty states. When the items are ready it
 * calls `children(items)`.
 *
 * @param {{list: ReturnType<import('./usePrivateList.js').usePrivateList>, emptyText: string, children: (items: object[]) => import('react').ReactNode}} props
 */
export default function ListState({ list, emptyText, children }) {
  if (list.status === 'no-user') {
    return <p className="submissions__state">Tria un usuari per veure aquest llistat.</p>
  }
  if (list.status === 'loading') {
    return (
      <p className="submissions__state" role="status">
        Carregant…
      </p>
    )
  }
  if (list.status === 'error') return <ErrorMessage error={list.error} onRetry={list.retry} />
  if (list.items.length === 0) return <p className="submissions__state">{emptyText}</p>
  return children(list.items)
}
