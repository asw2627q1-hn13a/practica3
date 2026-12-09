import { Link, useSearchParams } from 'react-router'
import '../styles/Submissions.css'
import { users } from '../api'
import { useApiData } from '../utils/useApiData.js'
import CommentItem from './CommentItem.jsx'
import ErrorMessage from './ErrorMessage.jsx'
import SubmissionList from './SubmissionList.jsx'

const CommentList = ({ items }) => (
  <ol className="comment-item-list">
    {items.map((comment) => (
      <CommentItem key={comment.id} comment={comment} />
    ))}
  </ol>
)

const SubmissionsOf = ({ items }) => <SubmissionList submissions={items} />

/** The activity listings of a profile, in the order of the Rails web. */
const ACTIVITY = [
  {
    key: 'submissions',
    label: 'submissions',
    load: users.listSubmissions,
    List: SubmissionsOf,
    empty: 'Encara no ha enviat cap submission.',
  },
  {
    key: 'comments',
    label: 'comentaris',
    load: users.listComments,
    List: CommentList,
    empty: 'Encara no ha escrit cap comentari.',
  },
  {
    key: 'favorite-submissions',
    label: 'submissions preferides',
    load: users.listFavoriteSubmissions,
    List: SubmissionsOf,
    empty: 'Encara no té cap submission preferida.',
  },
  {
    key: 'favorite-comments',
    label: 'comentaris preferits',
    load: users.listFavoriteComments,
    List: CommentList,
    empty: 'Encara no té cap comentari preferit.',
  },
]

/**
 * Tabs with the activity of a user (FE-19). The open tab is in the URL
 * (?activity=comments), so it can be linked and the back button works.
 */
export default function UserActivity({ userId }) {
  const [searchParams] = useSearchParams()
  const current = ACTIVITY.find((tab) => tab.key === searchParams.get('activity')) ?? ACTIVITY[0]
  const { data, error, loading, retry } = useApiData((signal) => current.load(userId, { signal }), [
    userId,
    current.key,
  ])

  return (
    <section className="user-activity">
      <nav className="user-activity__tabs" aria-label="Activitat">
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

      {loading && (
        <p className="muted" role="status">
          Carregant…
        </p>
      )}
      {error && <ErrorMessage error={error} onRetry={retry} />}
      {data && data.length === 0 && <p className="muted">{current.empty}</p>}
      {data && data.length > 0 && <current.List items={data} />}
    </section>
  )
}
