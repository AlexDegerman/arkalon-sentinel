import 'server-only'
import { Pool } from 'pg'

const globalForPool = globalThis as unknown as { sentinelPool?: Pool }

// Connection variables are read here so next build never needs them
export const pool =
  globalForPool.sentinelPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl:
      process.env.DATABASE_SSL === 'false'
        ? false
        : { rejectUnauthorized: false }
  })

if (process.env.NODE_ENV !== 'production') globalForPool.sentinelPool = pool
