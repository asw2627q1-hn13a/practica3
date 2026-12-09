import '../../styles/Submissions.css'
import '../../styles/PrivateLists.css'
import { users } from '../../api'
import SubmissionList from '../../components/SubmissionList.jsx'
import ListState from './ListState.jsx'
import { usePrivateList } from './usePrivateList.js'

/**
 * Hidden submissions of the active user (FE-20): /hidden
 * GET /users/{id}/hidden (private: the API answers 403 for any other user).
 */
export default function HiddenPage() {
  const list = usePrivateList(users.listHidden)

  return (
    <section className="submissions private-list">
      <h1 className="page-title">hidden</h1>
      <ListState list={list} emptyText="No has amagat cap submission.">
        {(items) => <SubmissionList submissions={items} />}
      </ListState>
    </section>
  )
}
