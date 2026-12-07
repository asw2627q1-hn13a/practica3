import { Link } from 'react-router'
import { paths } from '../../routes.js'
import { day } from './format.js'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** One submission of a profile listing: title (+ domain) and the HN sub-line. */
export function SubmissionRow({ item: submission }) {
  const { id, title, url, domain, points, comments_count: comments, user, created_at: createdAt } = submission

  return (
    <li className="activity-item">
      <div className="activity-item__title">
        {url ? <a href={url}>{title}</a> : <Link to={paths.submission(id)}>{title}</Link>}
        {domain && <span className="activity-item__domain"> ({domain})</span>}
      </div>
      <div className="activity-item__meta">
        {plural(points ?? 0, 'point')} by <Link to={paths.user(user.id)}>{user.username}</Link>{' '}
        {day(createdAt)} | <Link to={paths.submission(id)}>{comments ? plural(comments, 'comment') : 'discuss'}</Link>
      </div>
    </li>
  )
}

/** One comment of a profile listing: who, when, on which submission, and the text. */
export function CommentRow({ item: comment }) {
  const { id, body, user, submission, created_at: createdAt } = comment

  return (
    <li className="activity-item">
      <div className="activity-item__meta">
        <Link to={paths.user(user.id)}>{user.username}</Link> <Link to={paths.comment(id)}>{day(createdAt)}</Link>
        {submission && (
          <>
            {' '}
            | on: <Link to={paths.submission(submission.id)}>{submission.title}</Link>
          </>
        )}
      </div>
      <div className="activity-item__body">{body}</div>
    </li>
  )
}
