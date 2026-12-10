import { Link } from 'react-router'
import { useVote } from '../features/votes/useVote.js'
import { VoteButton, VoteError } from '../features/votes/VoteButton.jsx'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'
import SubmissionOwnerActions from './SubmissionOwnerActions.jsx'

const plural = (n, singular, plural) => (n === 1 ? `1 ${singular}` : `${n} ${plural}`)

/**
 * Header of the submission detail page (FE-08): title, metadata and, for ask/text
 * submissions, the body text. A `url` submission's title links out; otherwise it
 * is plain text (we are already on its page). The author links to its profile.
 * Its author also sees "edita | esborra" (FE-10).
 *
 * An optional `actions` node (FE-18) is shown at the end of the meta line.
 *
 * @param {{submission: object, actions?: import('react').ReactNode}} props
 */
export default function SubmissionHeader({ submission, actions }) {
  const { title, url, domain, submission_type, text, comments_count, user, created_at } = submission
  const vote = useVote('submission', submission)
  const isExternal = submission_type === 'url' && Boolean(url)

  return (
    <header className="submission-detail__header">
      <h1 className="submission-detail__title">
        {isExternal ? (
          <a className="submission-detail__link" href={url} target="_blank" rel="noreferrer noopener">
            {title}
          </a>
        ) : (
          title
        )}
        {domain && <span className="submission-detail__domain"> ({domain})</span>}
      </h1>
      <p className="submission-detail__meta muted">
        <VoteButton vote={vote} />
        {plural(vote.points, 'punt', 'punts')}
        {user && (
          <>
            {' per '}
            <Link className="submission-detail__author" to={paths.user(user.id)}>
              {user.username}
            </Link>
          </>
        )}{' '}
        <time dateTime={created_at}>{relativeTime(created_at)}</time>
        {' · '}
        {comments_count === 0 ? 'cap comentari' : plural(comments_count, 'comentari', 'comentaris')}
        {actions && <>{' · '}{actions}</>}
      </p>
      <VoteError vote={vote} />
      {text && <div className="submission-detail__text">{text}</div>}
      <SubmissionOwnerActions submission={submission} />
    </header>
  )
}
