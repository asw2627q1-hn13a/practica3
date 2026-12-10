import '../styles/CommentsPage.css'
import { comments as commentsApi } from '../api'
import CommentItem from '../components/CommentItem.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { useApiData } from '../utils/useApiData.js'

/** Latest comments from all users (FE-14). */
export default function CommentsPage() {
  const { data: comments, error, loading, retry } = useApiData(
    (signal) => commentsApi.list({ signal }),
    [],
  )

  return (
    <section className="comments-page">
      <h1 className="page-title">comentaris recents</h1>

      {loading && (
        <p className="comments-page__state muted" role="status">
          Carregant…
        </p>
      )}
      {error && <ErrorMessage error={error} onRetry={retry} />}
      {comments && comments.length === 0 && (
        <p className="comments-page__state muted">Encara no hi ha cap comentari.</p>
      )}
      {comments && comments.length > 0 && (
        <ol className="comment-item-list">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </ol>
      )}
    </section>
  )
}
