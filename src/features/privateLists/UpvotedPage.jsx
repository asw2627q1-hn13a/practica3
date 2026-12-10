import '../../styles/Submissions.css'
import '../../styles/PrivateLists.css'
import { users } from '../../api'
import SubmissionList from '../../components/SubmissionList.jsx'
import CommentRow from './CommentRow.jsx'
import ListState from './ListState.jsx'
import { usePrivateList } from './usePrivateList.js'

/**
 * Upvoted submissions and comments of the active user (FE-20): /upvoted
 * GET /users/{id}/upvoted/submissions and /upvoted/comments (private). Each
 * section loads, fails and retries on its own. When an item is unvoted here (the arrow
 * of FE-16) it goes out of its list at once, without loading it again.
 */
export default function UpvotedPage() {
  const submissions = usePrivateList(users.listUpvotedSubmissions)
  const comments = usePrivateList(users.listUpvotedComments)

  return (
    <section className="submissions private-list">
      <h1 className="page-title">upvoted</h1>

      <h2 className="private-list__heading">submissions</h2>
      <ListState list={submissions} emptyText="No has votat cap submission.">
        {(items) => (
          <SubmissionList
            submissions={items}
            onVoteChange={(submission, voted) => {
              if (!voted) submissions.remove(submission.id)
            }}
          />
        )}
      </ListState>

      <h2 className="private-list__heading">comments</h2>
      <ListState list={comments} emptyText="No has votat cap comentari.">
        {(items) => (
          <ul className="comment-list">
            {items.map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                onVoteChange={(voted) => {
                  if (!voted) comments.remove(comment.id)
                }}
              />
            ))}
          </ul>
        )}
      </ListState>
    </section>
  )
}
