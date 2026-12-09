/**
 * Format an ISO UTC timestamp string into a clean local date-time label.
 */
export function formatDateTime(isoString) {
  if (!isoString) {
    return '—'
  }
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return isoString
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format a 0–1 confidence score (or null) as a clean percentage string.
 */
export function formatConfidence(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const numeric = Number(value)
  const percent = numeric <= 1 ? numeric * 100 : numeric
  return `${percent.toFixed(1)}%`
}

/**
 * Extract the basename from a stored relative path like `reports/abc_road.jpg`.
 */
export function getStoredFilename(storedPath) {
  if (!storedPath) {
    return ''
  }
  const normalized = String(storedPath).replace(/\\/g, '/')
  const parts = normalized.split('/')
  return parts[parts.length - 1] || normalized
}
