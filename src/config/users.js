// Hardcoded users of the client (FE-03).
//
// There is no login: the user is chosen from a dropdown on the main page and the
// service layer sends their api-key in the X-API-KEY header on every request
// (see api/core/activeUser.js and api/core/client.js).
//
// Each api-key must belong to a user that EXISTS in the back-end database you are
// using, and the list must have MORE THAN TWO users (requirement of lliurament 3).
// These keys are for testing only: do not put your personal api-key here.
//
// TODO (Marc): replace every PLACEHOLDER-API-KEY-* below with a real api-key.
//   - Local back-end:   the users created by `db:seed`. Read their api-key in the
//                       Rails console or in the user profile of the web app.
//   - Deployed (Render): log in at https://practica1-65h7.onrender.com/, open your
//                       profile and copy the "your api-key" field.
// TODO (Marc): replace the `userId` of every user with the NUMERIC id that user has in
//   the same back-end database (Rails console: `User.find_by(...).id`, or the id in the
//   URL of their profile, /users/{id}). The private listings of FE-20 (/hidden and
//   /upvoted) call /users/{userId}/hidden and /users/{userId}/upvoted/*, and the API
//   only answers if that id is the one of the api-key user (403 otherwise).
// `label` is just the name shown in the dropdown; it does not need to match the
// user's real nickname, but it is clearer if it does.

export const USERS = [
  { id: 'user-1', userId: 11, label: 'Usuari 1', apiKey: 'SQBBAdUpXzLweChCV5ugnt8y' },
  { id: 'user-2', userId: 12, label: 'Usuari 2', apiKey: 've4SALnzXoJkAtZ5J4dXCkHc' },
  { id: 'user-3', userId: 13, label: 'Usuari 3', apiKey: 'nUMBTd337CuKpJ2ZGGALjfHz' },
]

/** User selected by default on first load, when nobody has been chosen yet. */
export const DEFAULT_USER = USERS[0]

/** Finds a hardcoded user by their api-key, or undefined if there is no match. */
export function findUserByApiKey(apiKey) {
  return USERS.find((user) => user.apiKey === apiKey)
}
