// Short relative time ("fa 3 h") from an ISO date-time string, using Intl.
// Used by the submissions listing (FE-06) to show when each item was created.
// Falls back to the raw string if the date cannot be parsed.

const DIVISIONS = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 7, unit: 'day' },
  { amount: 4.34524, unit: 'week' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
]

const formatter = new Intl.RelativeTimeFormat('ca', { numeric: 'auto', style: 'short' })

/**
 * @param {string} isoDate ISO date-time, e.g. submission.created_at
 * @returns {string} e.g. "fa 3 h", or the raw input if it is not a valid date
 */
export function relativeTime(isoDate) {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate ?? ''

  let duration = (date.getTime() - Date.now()) / 1000 // seconds; negative = past
  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return formatter.format(Math.round(duration), division.unit)
    }
    duration /= division.amount
  }
  return formatter.format(Math.round(duration), 'year')
}
