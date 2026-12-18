// database setup, seeding, and cleanup helpers

import { execSync } from 'child_process'
import db from '../db'
import { users, UserPatchSchema, providers, ProviderPatchSchema } from '../db/schema'
import { sql } from 'drizzle-orm'
import { TEST_DATA } from './test-data'

// utils ----------------------------------------

/**
 * push the schema to the test database
 */
export function pushTestSchema() {
  execSync('drizzle-kit push')
}

/**
 * insert a default user for tests, with optional field overrides
 */
export async function insertDefaultUser(overrides: UserPatchSchema = {}) {
  const [user] = await db
    .insert(users)
    .values({
      ...TEST_DATA.user,
      ...overrides
    })
    .returning()

  return user
}

/**
 * insert a default provider for tests, with optional field overrides
 */
export async function insertDefaultProvider(overrides: ProviderPatchSchema = {}) {
  const [provider] = await db
    .insert(providers)
    .values({
      ...TEST_DATA.provider,
      ...overrides
    })
    .returning()

  return provider
}

/**
 * delete all data from the tables by table names provided
 */
export async function cleanUpTables(tableNames: string[] = []) {
  // drop all tables
  for (const table of tableNames) {
    await db.run(sql.raw(`DELETE FROM ${table}`))
  }
}
