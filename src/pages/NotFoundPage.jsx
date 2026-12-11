import { Link } from 'react-router'
import { paths } from '../routes.js'

/** Shown for any URL that does not match a route. */
export default function NotFoundPage() {
  return (
    <section className="placeholder-page">
      <h1 className="page-title">Pàgina no trobada</h1>
      <p className="muted">
        Aquí no hi ha res. <Link to={paths.news}>Torna a la portada</Link>.
      </p>
    </section>
  )
}
