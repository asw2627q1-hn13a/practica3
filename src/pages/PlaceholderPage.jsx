/**
 * Temporary page for the routes whose story is not done yet. Each story replaces
 * its <PlaceholderPage> in App.jsx with the real page.
 */
export default function PlaceholderPage({ title, story }) {
  return (
    <section className="placeholder-page">
      <h1 className="page-title">{title}</h1>
      <p className="muted">
        Aquesta pàgina encara no està disponible{story ? ` (${story})` : ''}.
      </p>
    </section>
  )
}
