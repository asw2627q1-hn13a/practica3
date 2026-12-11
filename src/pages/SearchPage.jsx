import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import '../styles/SearchPage.css'
import { submissions as submissionsApi } from '../api'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { useVote } from '../features/votes/useVote.js'
import { VoteButton, VoteError } from '../features/votes/VoteButton.jsx'
import { paths } from '../routes.js'
import { relativeTime } from '../utils/relativeTime.js'
import { plural } from '../utils/plural.js'

/** One matching submission in the results list (HN-style: title + subtext). */
function SearchResult({ submission }) {
  const { id, title, url, domain, submission_type, comments_count, user, created_at } = submission
  const vote = useVote('submission', submission)
  const isExternal = submission_type === 'url' && Boolean(url)

  return (
    <li className="search-result">
      <p className="search-result__title">
        <VoteButton vote={vote} />
        {isExternal ? (
          <a href={url} target="_blank" rel="noreferrer noopener">
            {title}
          </a>
        ) : (
          <Link to={paths.submission(id)}>{title}</Link>
        )}
        {domain && <span className="search-result__domain"> ({domain})</span>}
      </p>
      <p className="search-result__meta">
        {typeof vote.points === 'number' && `${plural(vote.points, 'punt', 'punts')} `}per {user?.username}{' '}
        <time dateTime={created_at}>{relativeTime(created_at)}</time>
        {' · '}
        <Link to={paths.submission(id)}>
          {comments_count === 0 ? 'cap comentari' : plural(comments_count, 'comentari', 'comentaris')}
        </Link>
      </p>
      <VoteError vote={vote} />
    </li>
  )
}

/**
 * Search page (FE-07): lists the submissions whose title matches the query `q`
 * of the URL (the top bar's search box fills it). The service layer searches in
 * the title: submissions.list({ q }).
 *
 * The loading state is derived from the query itself (results are tagged with the
 * query they belong to), so the effect only sets state inside its async callbacks
 * — there is no synchronous set-state in the effect body.
 */
export default function SearchPage() {
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()

  // Result of the last finished request: { query, results } or { query, error }.
  const [outcome, setOutcome] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!query) return undefined
    let active = true
    const controller = new AbortController()

    submissionsApi
      .list({ q: query }, { signal: controller.signal })
      .then((results) => {
        if (active) setOutcome({ query, results })
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') setOutcome({ query, error: err })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [query, reloadKey])

  function retry() {
    setOutcome(null)
    setReloadKey((key) => key + 1)
  }

  // An outcome belongs to the current query only when its `query` matches; while
  // it does not (query just changed, or retry cleared it), we are loading.
  const settled = outcome && outcome.query === query

  let body
  if (!query) {
    body = <p className="muted">Escriu un terme a la barra de cerca per trobar submissions.</p>
  } else if (!settled) {
    body = (
      <p className="muted" role="status">
        Cercant…
      </p>
    )
  } else if (outcome.error) {
    body = <ErrorMessage error={outcome.error} onRetry={retry} />
  } else if (outcome.results.length === 0) {
    body = <p className="muted">No s&apos;ha trobat cap submission per «{query}».</p>
  } else {
    body = (
      <ol className="search-results">
        {outcome.results.map((submission) => (
          <SearchResult key={submission.id} submission={submission} />
        ))}
      </ol>
    )
  }

  return (
    <section className="search-page">
      <h1 className="page-title">search</h1>
      {query && <p className="search-page__query muted">Resultats per «{query}»</p>}
      {body}
    </section>
  )
}
