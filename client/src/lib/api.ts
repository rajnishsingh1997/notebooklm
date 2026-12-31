import { ApiError } from '@/lib/api-error'
import { SERVER_URL } from '@/lib/auth-client'

type ErrorBody = { error?: string; details?: unknown }

/**
 * The server sends Zod failures as `{ error: "Validation failed", details:
 * { field: ["message"] } }`. Prefer the first field message, which says what
 * to fix ("Title is required"), over the generic one.
 */
function getErrorMessage(body: ErrorBody | null) {
  const details = body?.details

  if (details && typeof details === 'object') {
    for (const messages of Object.values(details)) {
      if (Array.isArray(messages) && typeof messages[0] === 'string') {
        return messages[0]
      }
    }
  }

  return body?.error ?? 'Request failed'
}

/** Turns a non-2xx response into an ApiError with the server's message. */
export async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ErrorBody | null
  return new ApiError(response.status, getErrorMessage(body), body?.details)
}

/**
 * Calls the Express server with the Better Auth session cookie and returns the
 * parsed JSON. Throws ApiError for non-2xx responses.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)

  if (
    options.body &&
    !headers.has('Content-Type') &&
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${SERVER_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  })

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  return (await response.json().catch(() => null)) as T
}
