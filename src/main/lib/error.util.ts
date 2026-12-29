import axios from 'axios'

/**
 * Safely logs an adapter/HTTP error without leaking request headers or API keys,
 * then throws a clean, user-safe error message.
 */
export function handleAdapterError(error: unknown, scope?: string): never {
  const prefix = scope ? `[${scope}] ` : ''
  const label = scope ?? 'Adapter'

  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    console.error(`${prefix}HTTP ${status ?? 'network'}: ${error.message}`)
    throw new Error(`${label} request failed (HTTP ${status ?? error.message ?? 'network error'}).`)
  }

  if (error instanceof Error) {
    console.error(`${prefix}${error.message}`)
    throw new Error(`Something went wrong while running ${label}.`)
  }

  console.error(`${prefix}Unknown error`)
  throw new Error(`Something went wrong while running ${label}.`)
}
