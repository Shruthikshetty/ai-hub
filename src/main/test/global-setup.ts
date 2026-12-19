import { execSync } from 'child_process'
import { parse } from 'dotenv'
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

  // get env variables
  const parsedEnv = parse(fs.readFileSync(envTestPath, 'utf-8'))
  const testDatabaseUrl = parsedEnv.DATABASE_URL?.trim()

  //check if database url is defined
  if (!testDatabaseUrl) {
    throw new Error('DATABASE_URL is missing in .env.test.')
  }

  execSync('drizzle-kit push', {
    env: {
      ...process.env,
      DATABASE_URL: testDatabaseUrl
    }
  }) // push test schema
}
