/**
 * Util to cache data in memory for story data like web scrape results that might need access in parts.
 */

import {
  DEFAULT_MEMORY_CACHE_MAX_ENTRIES,
  DEFAULT_MEMORY_CACHE_TTL_MS
} from '../constants/config.constants'

type CacheEntry<T> = {
  value: T
  expiresAt: number
}

/**
 * Simple bounded in-memory TTL cache.
 */
export class MemoryCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>()
  private readonly ttlMs: number
  private readonly maxEntries: number

  // constructor to set the initial values
  constructor({
    ttlMs = DEFAULT_MEMORY_CACHE_TTL_MS,
    maxEntries = DEFAULT_MEMORY_CACHE_MAX_ENTRIES
  }: {
    ttlMs?: number
    maxEntries?: number
  } = {}) {
    this.ttlMs = ttlMs
    this.maxEntries = maxEntries
  }

  // get value by key
  get(key: string): T | null {
    const entry = this.store.get(key)

    if (!entry) return null

    // check if it has expired
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }

    return entry.value
  }

  // set a value in the cache store
  set(key: string, value: T): void {
    // delete from store if the key already exists
    if (this.store.has(key)) this.store.delete(key)

    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs })

    // enforce max length by removing the oldest entry
    if (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value // the first key inserted
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey)
      }
    }
  }

  // delete by key
  delete(key: string): void {
    this.store.delete(key)
  }

  // wipe out the store
  clear(): void {
    this.store.clear()
  }
}
