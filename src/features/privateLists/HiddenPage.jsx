import '../../styles/Submissions.css'
import '../../styles/PrivateLists.css'
import { users } from '../../api'
import SubmissionList from '../../components/SubmissionList.jsx'
import HideButton from '../../components/HideButton.jsx'
import ListState from './ListState.jsx'
import { usePrivateList } from './usePrivateList.js'

/**
 * Hidden submissions of the active user (FE-20): /hidden
 * GET /users/{id}/hidden (private: the API answers 403 for any other user).
 * Every row has a "mostra" button (FE-18) that shows the submission again and
 * takes it out of this list.
 */
export default function HiddenPage() {
  const list = usePrivateList(users.listHidden)

  return (
    <section className="submissions private-list">
      <h1 className="page-title">hidden</h1>
      <ListState list={list} emptyText="No has amagat cap submission.">
        {(items) =>
          items.length === 0 ? (
            // ListState checks for emptiness before it calls this, so an empty list
            // only appears after the last "mostra" (FE-18).
            <p className="submissions__state">No has amagat cap submission.</p>
          ) : (
            <SubmissionList
              submissions={items}
              renderActions={(s) => (
                <HideButton submissionId={s.id} hidden onChange={() => list.remove(s.id)} />
              )}
            />
          )
        }
      </ListState>
    </section>
  )
}
