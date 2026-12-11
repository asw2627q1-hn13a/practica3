import { Link } from 'react-router'
import { users } from '../api'
import CommentTree from '../components/CommentTree.jsx'
import { paths } from '../routes.js'
import '../styles/SubmissionDetail.css'
import '../styles/ThreadsPage.css'
import { usePrivateList } from '../features/privateLists/usePrivateList.js'
import ListState from '../features/privateLists/ListState.jsx'

/**
 * The active user's comment threads (FE-15), with replies and context links to
 * the submission and, when the root comment is a reply, its parent.
 */
export default function ThreadsPage() {
  const list = usePrivateList(users.listThreads)

  return (
    <section className="threads-page">
      <h1 className="page-title">threads</h1>
      <ListState list={list} emptyText="Encara no has fet cap comentari.">
        {(threads) => (
          <ol className="thread-list">
            {threads.map((thread) => {
              const hasSubmission = thread.submission?.id != null
              const hasParent = thread.parent_id != null

              return (
                <li className="thread-list__item" key={thread.id}>
                  {(hasSubmission || hasParent) && (
                    <p className="thread-list__context muted">
                      {hasSubmission && (
                        <>
                          sobre:{' '}
                          <Link to={paths.submission(thread.submission.id)}>
                            {thread.submission.title}
                          </Link>
                        </>
                      )}
                      {hasParent && (
                        <>
                          {hasSubmission && ' · '}
                          <Link to={paths.comment(thread.parent_id)}>pare</Link>
                        </>
                      )}
                    </p>
                  )}
                  <CommentTree comments={[thread]} />
                </li>
              )
            })}
          </ol>
        )}
      </ListState>
    </section>
  )
}
