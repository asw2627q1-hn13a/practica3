import { Outlet, useLocation } from 'react-router'
import '../styles/Layout.css'
import ErrorBoundary from './ErrorBoundary.jsx'
import Header from './Header.jsx'

/**
 * Frame shared by every page (FE-04): top bar + content of the current route.
 * Each page is rendered inside its own ErrorBoundary, so an error in one page
 * keeps the top bar usable to go somewhere else (the boundary is reset when
 * the user navigates to another page).
 */
export default function Layout({ userArea = null }) {
  const { pathname } = useLocation()

  return (
    <div className="hn-page">
      <a className="skip-link" href="#main">
        Salta al contingut
      </a>
      <Header userArea={userArea} />
      <main id="main" className="hn-main">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
