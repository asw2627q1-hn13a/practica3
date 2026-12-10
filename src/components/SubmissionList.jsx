import SubmissionItem from './SubmissionItem.jsx'

/**
 * Ordered list of submissions (FE-06). Pure presentation: it receives the array
 * and renders one SubmissionItem per entry, numbered like Hacker News.
 *
 * With `renderActions(submission)` (FE-18), each row gets the node it returns as
 * its actions. The list itself does not decide what those actions are.
 *
 * @param {{submissions: object[], renderActions?: (submission: object) => import('react').ReactNode}} props
 */
export default function SubmissionList({ submissions, renderActions }) {
  return (
    <ol className="submission-list">
      {submissions.map((submission, index) => (
        <SubmissionItem
          key={submission.id}
          submission={submission}
          rank={index + 1}
          actions={renderActions?.(submission)}
        />
      ))}
    </ol>
  )
}
