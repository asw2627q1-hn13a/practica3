import { createContext } from 'react'

/**
 * Votes of the active user (FE-16), shared by every page. `null` when there is no
 * <VotesProvider> above, in which case nothing can be voted (see useVote).
 *
 * @type {import('react').Context<null | {
 *   userId: number|null,
 *   status: 'no-user'|'loading'|'ready'|'error',
 *   isVoted: (kind: 'submission'|'comment', id: number|string) => boolean,
 *   setVoted: (kind: 'submission'|'comment', id: number|string, voted: boolean) => void,
 *   request: () => void,
 * }>}
 */
export const VotesContext = createContext(null)
