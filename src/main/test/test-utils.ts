/**
 * this file contains utils unit in test files only
 */
import { expect } from 'vitest'

export function assertHasData<T>(result: T): asserts result is Extract<T, { data: unknown }> {
  if (!result || typeof result !== 'object' || !('data' in result)) {
    expect.unreachable(`Expected data in response, got: ${JSON.stringify(result)}`)
  }
}
