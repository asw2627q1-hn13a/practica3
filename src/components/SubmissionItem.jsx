import { Link } from 'react-router'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'

const plural = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`)

/**
 * One row of a submissions listing, Hacker News style (FE-06).
 *
 * A `url` submission's title links out to the external URL; an `ask` submission
 * links to its own detail page (FE-08). The comments count always links to the
 * detail page.
 *
 * An optional `actions` node (for example a HideButton, FE-18) is shown at the
 * end of the meta line. This component does not know what the actions do.
 *
 * @param {{submission: object, rank?: number, actions?: import('react').ReactNode}} props
 */
export default function SubmissionItem({ submission, rank, actions }) {
  const { id, title, url, domain, submission_type, points, comments_count, user, created_at } = submission

  const detailHref = paths.submission(id)
  const isExternal = submission_type === 'url' && Boolean(url)

  return (
    <li className="submission">
      {rank != null && <span className="submission__rank">{rank}.</span>}
      <div className="submission__main">
        <p className="submission__title">
          {isExternal ? (
            <a className="submission__link" href={url} target="_blank" rel="noreferrer noopener">
              {title}
            </a>
          ) : (
            <Link className="submission__link" to={detailHref}>
              {title}
            </Link>
          )}
          {domain && <span className="submission__domain"> ({domain})</span>}
        </p>
        <p className="submission__meta">
          <span className="submission__points">{plural(points, 'punt', 'punts')}</span>
          {' per '}
          {user?.username &&
            (user.id != null ? (
              <Link className="submission__author" to={paths.user(user.id)}>
                {user.username}
              </Link>
            ) : (
              <span className="submission__author">{user.username}</span>
            ))}
          {' '}
          <time className="submission__time" dateTime={created_at}>
            {relativeTime(created_at)}
          </time>
          {' · '}
          <Link className="submission__comments" to={detailHref}>
            {comments_count === 0 ? 'cap comentari' : plural(comments_count, 'comentari', 'comentaris')}
          </Link>
          {actions && <>{' · '}{actions}</>}
        </p>
      </div>
    </li>
  )
}
