import { execSync } from 'child_process'

/**
 * set up that runs before all the test files
 * prevent reperforming same database operations again and again
 */
export function setup() {
  execSync('drizzle-kit push') // push test schema
}
