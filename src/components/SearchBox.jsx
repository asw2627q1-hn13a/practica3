import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { paths } from '../routes.js'

/**
 * Search box of the top bar. Submitting it opens the search page with `?q=`
 * (the results themselves are FE-07). On the search page it shows the current query.
 */
export default function SearchBox() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const currentQuery = pathname === paths.search() ? (searchParams.get('q') ?? '') : ''

  function handleSubmit(event) {
    event.preventDefault()
    const q = event.currentTarget.elements.q.value.trim()
    navigate(paths.search(q))
  }

  return (
    <form className="hn-search" role="search" onSubmit={handleSubmit}>
      {/* key: the field is reset whenever the query in the URL changes */}
      <input
        key={currentQuery}
        type="search"
        name="q"
        defaultValue={currentQuery}
        placeholder="search"
        aria-label="Search submissions"
      />
    </form>
  )
}
