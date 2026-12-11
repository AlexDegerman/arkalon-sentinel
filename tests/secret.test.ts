import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isValidInternalSecret, safeEqual } from '@/lib/secret'

describe('secret', () => {
  beforeEach(() => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', 'test-secret')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('safeEqual compares strings of any length without throwing', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('short', 'much-longer-string')).toBe(false)
  })

  it('isValidInternalSecret returns false for null and empty input', () => {
    expect(isValidInternalSecret(null)).toBe(false)
    expect(isValidInternalSecret('')).toBe(false)
  })

  it('isValidInternalSecret returns false for a wrong secret', () => {
    expect(isValidInternalSecret('wrong')).toBe(false)
  })

  it('isValidInternalSecret returns true for the exact secret', () => {
    expect(isValidInternalSecret('test-secret')).toBe(true)
  })

  it('isValidInternalSecret throws when INTERNAL_SERVICE_SECRET is unset', () => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', '')
    expect(() => isValidInternalSecret('test-secret')).toThrow(
      'INTERNAL_SERVICE_SECRET'
    )
  })
})
