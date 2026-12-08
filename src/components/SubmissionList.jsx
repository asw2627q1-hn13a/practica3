import SubmissionItem from './SubmissionItem.jsx'

/**
 * Ordered list of submissions (FE-06). Pure presentation: it receives the array
 * and renders one SubmissionItem per entry, numbered like Hacker News.
 *
 * @param {{submissions: object[]}} props
 */
export default function SubmissionList({ submissions }) {
  return (
    <ol className="submission-list">
      {submissions.map((submission, index) => (
        <SubmissionItem key={submission.id} submission={submission} rank={index + 1} />
      ))}
    </ol>
  )
}
