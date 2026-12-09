import { Route, Routes } from 'react-router'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import UserSelector from './components/UserSelector.jsx'
import Layout from './components/Layout.jsx'
import SubmissionsPage from './pages/SubmissionsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import EditProfilePage from './features/profile/EditProfilePage.jsx'
import HiddenPage from './features/privateLists/HiddenPage.jsx'
import UpvotedPage from './features/privateLists/UpvotedPage.jsx'

/**
 * Routes of the application (FE-04). All of them share the Layout (top bar).
 *
 * Each story replaces the <PlaceholderPage> of its route with the real page
 * (in src/pages/). Paths for links are in src/routes.js: keep both in sync.
 */
export default function App() {
  return (
    <ErrorBoundary>
      <header className="app-header">
        <UserSelector />
      </header>

      <Routes>
        <Route element={<Layout />}>
          <Route index element={<SubmissionsPage list="news" />} />
          <Route path="news" element={<SubmissionsPage list="news" />} />
          <Route path="newest" element={<SubmissionsPage list="newest" />} />
          <Route path="ask" element={<SubmissionsPage list="ask" />} />
          <Route path="search" element={<PlaceholderPage title="search" story="FE-07" />} />

          <Route path="submit" element={<PlaceholderPage title="submit" story="FE-09" />} />
          <Route path="submissions/:id" element={<PlaceholderPage title="submission" story="FE-08" />} />
          <Route path="submissions/:id/edit" element={<PlaceholderPage title="edit submission" story="FE-10" />} />

          <Route path="comments" element={<PlaceholderPage title="comments" story="FE-14" />} />
          <Route path="comments/:id" element={<PlaceholderPage title="comment" story="FE-13" />} />
          <Route path="comments/:id/edit" element={<PlaceholderPage title="edit comment" story="FE-12" />} />
          <Route path="threads" element={<PlaceholderPage title="threads" story="FE-15" />} />

          <Route path="favorites" element={<PlaceholderPage title="favorites" story="FE-17" />} />
          <Route path="hidden" element={<HiddenPage />} />
          <Route path="upvoted" element={<UpvotedPage />} />

          <Route path="users/:id" element={<PlaceholderPage title="profile" story="FE-19" />} />
          <Route path="users/:id/edit" element={<EditProfilePage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}
