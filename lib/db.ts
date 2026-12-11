import 'server-only'
import { Pool } from 'pg'
import type { PoolConfig } from 'pg'

// Connection variables are read here so next build never needs them
function getPoolConfig(): PoolConfig {
  const connectionString = process.env.DATABASE_URL
  let searchPath: string | null = null
  if (connectionString) {
    try {
      searchPath = new URL(connectionString).searchParams.get('search_path')
    } catch {}
  }

  return {
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl:
      process.env.DATABASE_SSL === 'false'
        ? false
        : { rejectUnauthorized: false },
    // Local schema isolation from the URL, unset in production
    options: searchPath ? `-c search_path=${searchPath}` : undefined
  }
}

const globalForPool = globalThis as unknown as { sentinelPool?: Pool }

export const pool = globalForPool.sentinelPool ?? new Pool(getPoolConfig())

if (process.env.NODE_ENV !== 'production') globalForPool.sentinelPool = pool

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err)
})
