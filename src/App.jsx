import './styles/App.css'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import SubmissionDetailPage from './features/submission-detail/SubmissionDetailPage.jsx'

function App() {
  // Temporary mount so the detail page can be run and reviewed on its own.
  // FE-04 (routing) will render this from the /submissions/:id route with the
  // real id from the URL instead of a hardcoded one.
  return (
    <ErrorBoundary>
      <SubmissionDetailPage id={1} />
    </ErrorBoundary>
  )
}

export default App
