import { Link, useSearchParams } from 'react-router'
import { users } from '../../api'
import ErrorMessage from '../../components/ErrorMessage.jsx'
import { CommentRow, SubmissionRow } from './ActivityItems.jsx'
import useApiData from './useApiData.js'

/** The activity listings of a profile, in the order of the Rails web. */
const ACTIVITY = [
  { key: 'submissions', label: 'submissions', load: users.listSubmissions, Row: SubmissionRow, empty: 'No submissions yet.' },
  { key: 'comments', label: 'comments', load: users.listComments, Row: CommentRow, empty: 'No comments yet.' },
  {
    key: 'favorite-submissions',
    label: 'favorite submissions',
    load: users.listFavoriteSubmissions,
    Row: SubmissionRow,
    empty: 'No favorite submissions yet.',
  },
  {
    key: 'favorite-comments',
    label: 'favorite comments',
    load: users.listFavoriteComments,
    Row: CommentRow,
    empty: 'No favorite comments yet.',
  },
]

/**
 * Tabs with the activity of a user (FE-19). The open tab is in the URL
 * (?activity=comments), so it can be linked and the back button works.
 */
export default function UserActivity({ userId }) {
  const [searchParams] = useSearchParams()
  const current = ACTIVITY.find((tab) => tab.key === searchParams.get('activity')) ?? ACTIVITY[0]
  const { data, error, loading, retry } = useApiData(
    (signal) => current.load(userId, { signal }),
    [userId, current.key],
  )

  return (
    <section className="user-activity">
      <nav className="user-activity__tabs" aria-label="Activity">
        {ACTIVITY.map((tab, index) => (
          <span key={tab.key}>
            {index > 0 && ' | '}
            <Link
              to={`?activity=${tab.key}`}
              aria-current={tab === current ? 'page' : undefined}
              className={tab === current ? 'is-active' : undefined}
            >
              {tab.label}
            </Link>
          </span>
        ))}
      </nav>

      {loading && <p className="user-activity__status">Loading…</p>}
      {error && <ErrorMessage error={error} onRetry={retry} />}
      {data && data.length === 0 && <p className="user-activity__status">{current.empty}</p>}
      {data && data.length > 0 && <ol className="user-activity__list">{data.map((entry) => <current.Row key={entry.id} item={entry} />)}</ol>}
    </section>
  )
}
