// database setup, seeding, and cleanup helpers

import { execSync } from 'child_process'
import db from '../db'
import { users, UserPatchSchema } from '../db/schema'
import { sql } from 'drizzle-orm'

export const DEFAULT_TEST_USER = {
  name: 'John Doe',
  age: 22,
  city: 'New York',
  email: 'test@gmail.com'
}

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
      ...DEFAULT_TEST_USER,
      ...overrides
    })
    .returning()

  return user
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
