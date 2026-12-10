import ErrorMessage from '../../components/ErrorMessage.jsx'

/**
 * Shows the common states for a user-scoped list (FE-15 threads and FE-20 private
 * lists): "choose a user", loading, error (with retry) and empty. When the items
 * are ready it calls `children(items)`.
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
