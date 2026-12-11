import { Link } from 'react-router'
import { useVote } from '../features/votes/useVote.js'
import { VoteButton, VoteError } from '../features/votes/VoteButton.jsx'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'
import { plural } from '../utils/plural.js'

/**
 * One row of a submissions listing, Hacker News style (FE-06).
 *
 * A `url` submission's title links out to the external URL; an `ask` submission
 * links to its own detail page (FE-08). The comments count always links to the
 * detail page.
 *
 * FE-16: other users' submissions have a vote arrow (see useVote); the points shown
 * are the ones after voting.
 *
 * An optional `actions` node (for example a HideButton, FE-18) is shown at the
 * end of the meta line. This component does not know what the actions do.
 *
 * `onVoteChange(voted)` is called when the API accepts a vote or an unvote of this row.
 *
 * @param {{submission: object, rank?: number, actions?: import('react').ReactNode, onVoteChange?: (voted: boolean) => void}} props
 */
export default function SubmissionItem({ submission, rank, actions, onVoteChange }) {
  const { id, title, url, domain, submission_type, comments_count, user, created_at } = submission
  const vote = useVote('submission', submission, { onChange: onVoteChange })

  const detailHref = paths.submission(id)
  const isExternal = submission_type === 'url' && Boolean(url)

  return (
    <li className="submission">
      {rank != null && <span className="submission__rank">{rank}.</span>}
      <VoteButton vote={vote} />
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
          {typeof vote.points === 'number' && (
            <>
              <span className="submission__points">{plural(vote.points, 'punt', 'punts')}</span>
              {' '}
            </>
          )}
          {'per '}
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
        <VoteError vote={vote} />
      </div>
    </li>
  )
}