import { APICallError, RetryError, AISDKError } from 'ai'

/**
 * Extract proper error message from the response body
 * by parsing the body and checking for the error message
 */
export function extractResponseMessage(body: string | undefined): string | null {
  if (!body) return null
  try {
    const parsed = JSON.parse(body)
    const msg = parsed?.error?.message ?? parsed?.message ?? parsed?.detail // following common patterns
    return typeof msg === 'string' && msg.trim() ? msg.trim() : null
  } catch {
    return null
  }
}

/**
 * Extract proper error message from streamText
 */
export function formatStreamError(error: unknown): string {
  // RetryError is the wrapper error the AI SDK throws when it automatically retries a failed request
  const root = RetryError.isInstance(error) ? error.lastError : error

  //APICallError is the error the AI SDK throws when the HTTP call to a provider fails — either the provider returned a non-2xx status (400, 401, 403, 404, 429, 500, etc.)
  if (APICallError.isInstance(root)) {
    const detail = extractResponseMessage(root.responseBody)

    switch (root.statusCode) {
      case 401:
      case 403:
        return detail ?? 'Invalid or unauthorized API key for this provider.'
      case 404:
        return detail ?? 'Model or endpoint not found for this provider.'
      case 429:
        return detail ?? 'Rate limit exceeded. Please try again in a moment.'
      default:
        if (root.statusCode && root.statusCode >= 500) {
          return detail ?? `Provider server error (${root.statusCode}).`
        }
        return detail ?? root.message
    }
  }

  //AISDKError is the base class for all errors thrown by the AI SDK itself
  if (AISDKError.isInstance(root)) {
    return root.message
  }

  // in case its instance of error
  if (root instanceof Error) {
    return root.message
  }

  // fallbacks
  return typeof root === 'string' ? root : 'An unexpected error occurred.'
}
