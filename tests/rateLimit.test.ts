import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

async function loadFreshRateLimit() {
  delete (globalThis as unknown as { sentinelIngestLimiter?: unknown })
    .sentinelIngestLimiter
  delete (globalThis as unknown as { sentinelLoginWindow?: unknown })
    .sentinelLoginWindow
  vi.resetModules()
  return import('@/lib/rateLimit')
}

describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('allows 120 ingest calls per slug per minute and blocks the 121st', async () => {
    const { allowIngest } = await loadFreshRateLimit()
    for (let i = 0; i < 120; i++) expect(allowIngest('rps')).toBe(true)
    expect(allowIngest('rps')).toBe(false)
  })

  it('keeps separate budgets for different slugs', async () => {
    const { allowIngest } = await loadFreshRateLimit()
    for (let i = 0; i < 120; i++) allowIngest('rps')
    expect(allowIngest('rps')).toBe(false)
    expect(allowIngest('daily')).toBe(true)
  })

  it('starts a new ingest window after 60 seconds', async () => {
    const { allowIngest } = await loadFreshRateLimit()
    for (let i = 0; i < 120; i++) allowIngest('rps')
    expect(allowIngest('rps')).toBe(false)
    vi.advanceTimersByTime(60000)
    expect(allowIngest('rps')).toBe(true)
  })

  it('sweeps expired windows every 100th call', async () => {
    const { allowIngest } = await loadFreshRateLimit()
    allowIngest('a')
    vi.advanceTimersByTime(61000)
    for (let i = 0; i < 99; i++) allowIngest('b')

    const limiter = (
      globalThis as unknown as {
        sentinelIngestLimiter: { windows: Map<string, unknown> }
      }
    ).sentinelIngestLimiter
    expect(limiter.windows.has('a')).toBe(false)
    expect(limiter.windows.has('b')).toBe(true)
    expect(limiter.windows.size).toBe(1)
  })

  it('blocks login after 20 failures within a minute', async () => {
    const { isLoginBlocked, recordLoginFailure } = await loadFreshRateLimit()
    for (let i = 0; i < 19; i++) {
      recordLoginFailure()
      expect(isLoginBlocked()).toBe(false)
    }
    recordLoginFailure()
    expect(isLoginBlocked()).toBe(true)
  })

  it('resets the login window after 60 seconds', async () => {
    const { isLoginBlocked, recordLoginFailure } = await loadFreshRateLimit()
    for (let i = 0; i < 20; i++) recordLoginFailure()
    expect(isLoginBlocked()).toBe(true)
    vi.advanceTimersByTime(60000)
    expect(isLoginBlocked()).toBe(false)
  })
})
