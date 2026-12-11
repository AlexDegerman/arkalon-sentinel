export const MAX_BODY_BYTES = 32768
export const MAX_CONTEXT_JSON_CHARS = 4096
export const RATE_WINDOW_MS = 60000
export const RATE_SWEEP_EVERY = 100
export const INGEST_RATE_LIMIT_PER_MINUTE = 120
export const LOGIN_FAILURE_LIMIT_PER_MINUTE = 20
export const ADMIN_COOKIE_MAX_AGE_SECONDS = 2592000
export const PAGE_SIZE = 50
export const MAX_PAGE = 1000

export const FIELD_LIMITS = {
  message: 2000,
  name: 128,
  stack: 8000,
  url: 512,
  component: 128,
  releaseSha: 32
} as const
