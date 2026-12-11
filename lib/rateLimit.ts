import {
  INGEST_RATE_LIMIT_PER_MINUTE,
  LOGIN_FAILURE_LIMIT_PER_MINUTE,
  RATE_SWEEP_EVERY,
  RATE_WINDOW_MS
} from '@/constants/limits'

type Window = { start: number; count: number }

type Limiter = { windows: Map<string, Window>; calls: number }

const globalForLimiter = globalThis as unknown as {
  sentinelIngestLimiter?: Limiter
}

// Keys are validated app slugs, so the map is bounded by ALLOWED_APPS
const limiter = (globalForLimiter.sentinelIngestLimiter ??= {
  windows: new Map(),
  calls: 0
})

function sweep(now: number): void {
  for (const [slug, window] of limiter.windows) {
    if (now - window.start >= RATE_WINDOW_MS) limiter.windows.delete(slug)
  }
}

export function allowIngest(appSlug: string): boolean {
  const now = Date.now()
  limiter.calls += 1
  if (limiter.calls % RATE_SWEEP_EVERY === 0) sweep(now)

  const current = limiter.windows.get(appSlug)
  if (!current || now - current.start >= RATE_WINDOW_MS) {
    limiter.windows.set(appSlug, { start: now, count: 1 })
    return true
  }

  current.count += 1
  return current.count <= INGEST_RATE_LIMIT_PER_MINUTE
}

type LoginWindow = { start: number; failures: number }

const globalForLogin = globalThis as unknown as {
  sentinelLoginWindow?: LoginWindow
}

// One counter, replaced when its minute ends
function currentLoginWindow(now: number): LoginWindow {
  const existing = globalForLogin.sentinelLoginWindow
  if (existing && now - existing.start < RATE_WINDOW_MS) return existing
  const fresh = { start: now, failures: 0 }
  globalForLogin.sentinelLoginWindow = fresh
  return fresh
}

export function isLoginBlocked(): boolean {
  return (
    currentLoginWindow(Date.now()).failures >= LOGIN_FAILURE_LIMIT_PER_MINUTE
  )
}

export function recordLoginFailure(): void {
  currentLoginWindow(Date.now()).failures += 1
}
