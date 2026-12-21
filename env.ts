// this file provides env in a type safe way

import { config } from 'dotenv'
import { expand } from 'dotenv-expand'
import path from 'node:path'
import { z } from 'zod'

//Load .env in dev mode
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env'
expand(
  config({
    path: path.resolve(process.cwd(), envFile)
  })
)

// In dev, ENCRYPTION_KEY must be provided via .env.
// In packaged builds generated and stored using safe storage
const encKeyError =
  process.env.NODE_ENV !== 'production'
    ? `ENCRYPTION_KEY is required in ${envFile}."`
    : 'Encryption key is required'

const EnvSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.string().default('development'),
  DATABASE_URL: z.url().default('file:dev.db'),
  ENCRYPTION_KEY: z.string({ error: encKeyError }).trim().min(1, { error: encKeyError })
})

export type ENV = z.infer<typeof EnvSchema>

const { data: env, error } = EnvSchema.safeParse(process.env)
if (error) {
  console.error('Invalid environment variables: ', error.flatten())
  process.exit(1)
}
//export type safe env
export default env as ENV
