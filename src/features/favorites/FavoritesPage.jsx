import '../../styles/Submissions.css'
import '../../styles/PrivateLists.css'
import { users } from '../../api'
import FavoriteButton from '../../components/FavoriteButton.jsx'
import SubmissionList from '../../components/SubmissionList.jsx'
import CommentRow from '../privateLists/CommentRow.jsx'
import ListState from '../privateLists/ListState.jsx'
import { usePrivateList } from '../privateLists/usePrivateList.js'

/**
 * Favorite submissions and comments of the active user (FE-17): /favorites
 * GET /users/{id}/favorites/submissions and /favorites/comments.
 *
 * Every item has a "treu de preferits" button. Taking it out removes the item from
 * its section, without fetching again. Each section loads, fails and retries on its own.
 */
export default function FavoritesPage() {
  const submissions = usePrivateList(users.listFavoriteSubmissions)
  const comments = usePrivateList(users.listFavoriteComments)

  return (
    <section className="submissions private-list">
      <h1 className="page-title">favorites</h1>

      <h2 className="private-list__heading">submissions</h2>
      <ListState list={submissions} emptyText="No tens cap submission preferida.">
        {(items) => (
          <SubmissionList
            submissions={items}
            renderActions={(s) => (
              <FavoriteButton kind="submission" id={s.id} favorited onChange={() => submissions.remove(s.id)} />
            )}
          />
        )}
      </ListState>

      <h2 className="private-list__heading">comments</h2>
      <ListState list={comments} emptyText="No tens cap comentari preferit.">
        {(items) => (
          <ul className="comment-list">
            {items.map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                actions={
                  <FavoriteButton kind="comment" id={comment.id} favorited onChange={() => comments.remove(comment.id)} />
                }
              />
            ))}
          </ul>
        )}
      </ListState>
    </section>
  )
}
