// Public entry point of the service layer. Components import from here:
//
//   import { submissions, ApiError } from '../api'
//   const items = await submissions.list({ list: 'newest' })
//
// Layout:  core/       client, active user, error format (shared by everything)
//          resources/  one module per API resource

export * as submissions from './resources/submissions.js'
export * as comments from './resources/comments.js'
export * as users from './resources/users.js'
export * as votes from './resources/votes.js'
export * as favorites from './resources/favorites.js'
export * as hidden from './resources/hidden.js'

export { getBaseUrl } from './core/client.js'
export { getActiveApiKey, setActiveApiKey, onActiveApiKeyChange } from './core/activeUser.js'
export { ApiError, isApiError, fieldErrorMessages } from './core/errors.js'