// Client routes (FE-04).
//
// Every link of the application is built from here, so a path is written in one
// single place. Pages use them like this:
//
//   import { paths } from '@/routes'
//   <Link to={paths.submission(item.id)}>{item.title}</Link>
//
// The paths follow the ones of the Rails web app (practica1) whenever possible.

const id = (value) => encodeURIComponent(String(value))

export const paths = {
  news: '/',
  newest: '/newest',
  ask: '/ask',
  comments: '/comments',
  threads: '/threads',
  submit: '/submit',
  hidden: '/hidden',
  upvoted: '/upvoted',
  favorites: '/favorites',

  /** Search page; `q` is optional. */
  search: (q) => (q ? `/search?${new URLSearchParams({ q })}` : '/search'),

  submission: (submissionId) => `/submissions/${id(submissionId)}`,
  editSubmission: (submissionId) => `/submissions/${id(submissionId)}/edit`,
  comment: (commentId) => `/comments/${id(commentId)}`,
  editComment: (commentId) => `/comments/${id(commentId)}/edit`,
  user: (userId) => `/users/${id(userId)}`,
  editUser: (userId) => `/users/${id(userId)}/edit`,
}

/** Links of the top bar, in order (same as the Rails web app). */
export const navLinks = [
  { to: paths.newest, label: 'new' },
  { to: paths.threads, label: 'threads' },
  { to: paths.comments, label: 'comments' },
  { to: paths.ask, label: 'ask' },
  { to: paths.submit, label: 'submit' },
]
