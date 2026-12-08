import { Link } from 'react-router'
import { paths } from '../routes.js'

/** Shown for any URL that does not match a route. */
export default function NotFoundPage() {
  return (
    <section className="placeholder-page">
      <h1 className="page-title">Page not found</h1>
      <p className="muted">
        There is nothing here. <Link to={paths.news}>Go back to the front page</Link>.
      </p>
    </section>
  )
}
