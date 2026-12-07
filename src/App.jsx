import './styles/App.css'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import SubmissionsPage from './features/submissions/SubmissionsPage.jsx'

// Temporary host for the submissions listing (FE-06). The app shell (header,
// navigation, routing) is FE-04; when it lands, its routes will render the pages
// and this file will just set up the layout around them.
function App() {
  return (
    <ErrorBoundary>
      <SubmissionsPage />
    </ErrorBoundary>
  )
}

export default App
