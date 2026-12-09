const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

/**
 * Normalized backend base URL.
 * Empty string means relative `/api/...` URLs are used (routed via Vite proxy in dev).
 */
export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '')

const DEFAULT_TIMEOUT_MS = 10000

/**
 * Builds a full API request URL from a path like `/api/health`.
 */
export function buildApiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath
}

/**
 * Reusable fetch wrapper with timeout support and safe JSON error parsing.
 * Distinguishes caller-initiated abort (e.g. component unmount) from request timeout.
 */
export async function apiRequest(path, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers = {}, signal, ...fetchOptions } = options

  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      controller.abort()
    } else {
      signal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const isFormData =
    typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData

  const requestHeaders = {
    Accept: 'application/json',
    ...(!isFormData && fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  }

  try {
    const response = await fetch(buildApiUrl(path), {
      ...fetchOptions,
      headers: requestHeaders,
      signal: controller.signal,
    })

    const contentType = response.headers.get('content-type') || ''
    const isJson = contentType.includes('application/json')
    const payload = isJson ? await response.json() : await response.text()

    if (!response.ok) {
      const errorMessage =
        (isJson && (payload?.error || payload?.message)) ||
        `Request failed with status ${response.status}`
      const error = new Error(errorMessage)
      error.status = response.status
      error.payload = payload
      throw error
    }

    return payload
  } catch (error) {
    if (error.name === 'AbortError') {
      if (timedOut) {
        throw new Error('Request timed out while waiting for the backend server.')
      }
      // Preserve caller AbortError so unmount cleanups do not trigger false error banners.
      throw error
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort)
    }
  }
}

/**
 * Reusable backend health-check helper.
 * Returns a normalized status object instead of throwing when offline or aborted.
 */
export async function checkApiHealth(options = {}) {
  try {
    const data = await apiRequest('/api/health', {
      method: 'GET',
      timeoutMs: options.timeoutMs ?? 4000,
      signal: options.signal,
    })
    return {
      connected: data?.status === 'ok',
      data,
      error: null,
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    return {
      connected: false,
      data: null,
      error: error.message || 'Backend service unavailable.',
    }
  }
}

/**
 * Fetch prototype road reports with optional status filter.
 */
export function fetchReports({ status = '', signal } = {}) {
  const params = new URLSearchParams()
  if (status) {
    params.set('status', status)
  }
  const query = params.toString()
  return apiRequest(`/api/reports${query ? `?${query}` : ''}`, {
    method: 'GET',
    signal,
  })
}

/**
 * Submit a prototype road damage report (FormData or JSON payload).
 */
export function submitReport(payload, { signal } = {}) {
  const body = payload instanceof FormData ? payload : JSON.stringify(payload)
  return apiRequest('/api/reports', {
    method: 'POST',
    body,
    signal,
  })
}

/**
 * Fetch detection history records with optional search, minPotholes, and limit.
 */
export function fetchHistory({ search = '', minPotholes = '', limit = '', signal } = {}) {
  const params = new URLSearchParams()
  if (search.trim()) {
    params.set('search', search.trim())
  }
  if (minPotholes !== '' && minPotholes !== null && minPotholes !== undefined) {
    params.set('min_potholes', String(minPotholes))
  }
  if (limit !== '' && limit !== null && limit !== undefined) {
    params.set('limit', String(limit))
  }
  const query = params.toString()
  return apiRequest(`/api/history${query ? `?${query}` : ''}`, {
    method: 'GET',
    signal,
  })
}

/**
 * Fetch a single detection history record by ID.
 */
export function fetchHistoryRecord(recordId, { signal } = {}) {
  return apiRequest(`/api/history/${recordId}`, {
    method: 'GET',
    signal,
  })
}

/**
 * Fetch database-backed detection and report analytics.
 */
export function fetchAnalytics({ signal } = {}) {
  return apiRequest('/api/analytics', {
    method: 'GET',
    signal,
  })
}

/**
 * Upload a road image file to POST /api/detect for YOLO pothole inference.
 */
export function detectImage(file, { signal } = {}) {
  const formData = new FormData()
  formData.append('image', file)

  return apiRequest('/api/detect', {
    method: 'POST',
    body: formData,
    timeoutMs: 30000,
    signal,
  })
}

/**
 * Build a safe backend image URL using API_BASE_URL from an API path or upload relative path.
 */
export function buildUploadUrl(pathOrRelative, { download = false } = {}) {
  if (!pathOrRelative) {
    return ''
  }
  const raw = String(pathOrRelative).trim()
  const apiPath = raw.startsWith('/api/')
    ? raw
    : `/api/uploads/${raw.replace(/^\/+/, '')}`
  const baseUrl = buildApiUrl(apiPath)
  if (!download) {
    return baseUrl
  }
  return baseUrl.includes('?') ? `${baseUrl}&download=1` : `${baseUrl}?download=1`
}
