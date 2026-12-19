import { execSync } from 'child_process'
import fs from 'node:fs'
import path from 'node:path'

/**
 * set up that runs before all the test files
 * prevent reperforming same database operations again and again
 */
export function setup() {
  const envTestPath = path.resolve(process.cwd(), '.env.test')
  // check if .env.test exists
  if (!fs.existsSync(envTestPath)) {
    throw new Error(
      '.env.test file is missing. Create it with a dedicated test DATABASE_URL before running tests.'
    )
  }

  execSync('drizzle-kit push') // push test schema
}
