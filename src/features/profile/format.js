/** "2026-12-07T10:00:00Z" -> "2026-12-07" (same format as the profile of the Rails web). */
export const day = (iso) => (iso ? String(iso).slice(0, 10) : '')
