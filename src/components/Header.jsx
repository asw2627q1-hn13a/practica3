import { Link, NavLink } from 'react-router'
import { navLinks, paths } from '../routes.js'
import SearchBox from './SearchBox.jsx'

/**
 * Hacker News-style orange top bar: logo, title, navigation links, search box
 * and, on the right, the user area (`userArea`, filled by the user selector of
 * FE-03). The link of the current page is shown in white.
 */
export default function Header({ userArea = null }) {
  return (
    <header className="hn-header">
      <div className="hn-header__brand">
        <Link to={paths.news} className="hn-header__logo" aria-label="Inici de Hacker News">
          Y
        </Link>
        <Link to={paths.news} className="hn-header__title">
          Hacker News
        </Link>
      </div>

      <nav className="hn-header__nav" aria-label="Principal">
        <ul>
          {navLinks.map(({ to, label }) => (
            <li key={to}>
              <NavLink to={to}>{label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <SearchBox />

      {userArea && <div className="hn-header__user">{userArea}</div>}
    </header>
  )
}
