// Hardcoded users of the client (FE-03).
//
// There is no login: the user is chosen from a dropdown on the main page and the
// service layer sends their api-key in the X-API-KEY header on every request
// (see api/core/activeUser.js and api/core/client.js).
//
// `userId` is the NUMERIC id of the user in the API. The private listings of FE-20
// (/hidden and /upvoted) call /users/{userId}/hidden and /users/{userId}/upvoted/*,
// and the API only answers if that id is the one of the api-key user (403 otherwise),
// so it must match the real user the api-key belongs to.
// `label` is just the name shown in the dropdown; it does not need to match the
// user's real nickname, but it is clearer if it does.

export const USERS = [
  { id: '1', userId: 1, label: 'Raúl Guasch', apiKey: 'uoZ3fuV3eoRQ5UKbD3KySd4H' },
  { id: '4', userId: 4, label: 'Alex Blanco', apiKey: 'zPMU5eFbTj6fS3VrRNDTYmD9' },
  { id: '6', userId: 6, label: 'Jan Santaliestra', apiKey: 'P9zypF6fL6hGPR2HGzrwRHjh' },
]

/** User selected by default on first load, when nobody has been chosen yet. */
export const DEFAULT_USER = USERS[0]

/** Finds a hardcoded user by their api-key, or undefined if there is no match. */
export function findUserByApiKey(apiKey) {
  return USERS.find((user) => user.apiKey === apiKey)
}