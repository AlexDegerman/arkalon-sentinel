import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FIELD_LIMITS } from '@/constants/limits'
import { parseIngestPayload } from '@/lib/ingestSchema'

describe('ingestSchema', () => {
  beforeEach(() => {
    vi.stubEnv('ALLOWED_APPS', 'network,daily,rps,labs,nexus,ops')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('accepts a minimal payload and applies defaults', () => {
    expect(parseIngestPayload({ appSlug: 'rps', message: 'boom' })).toEqual({
      appSlug: 'rps',
      message: 'boom',
      environment: 'production',
      level: 'error',
      source: 'app'
    })
  })

  it('rejects an app slug not in ALLOWED_APPS', () => {
    expect(
      parseIngestPayload({ appSlug: 'unknown', message: 'boom' })
    ).toBeNull()
  })

  it('rejects slugs with uppercase letters, invalid characters or over 32 characters', () => {
    vi.stubEnv('ALLOWED_APPS', `RPS,a_b,${'a'.repeat(33)}`)
    expect(parseIngestPayload({ appSlug: 'RPS', message: 'boom' })).toBeNull()
    expect(parseIngestPayload({ appSlug: 'a_b', message: 'boom' })).toBeNull()
    expect(
      parseIngestPayload({ appSlug: 'a'.repeat(33), message: 'boom' })
    ).toBeNull()
  })

  it('accepts a new slug as soon as it is added to ALLOWED_APPS', () => {
    expect(parseIngestPayload({ appSlug: 'atlas', message: 'boom' })).toBeNull()
    vi.stubEnv('ALLOWED_APPS', 'rps,atlas')
    expect(
      parseIngestPayload({ appSlug: 'atlas', message: 'boom' })?.appSlug
    ).toBe('atlas')
  })

  it('rejects a missing or empty message', () => {
    expect(parseIngestPayload({ appSlug: 'rps' })).toBeNull()
    expect(parseIngestPayload({ appSlug: 'rps', message: '' })).toBeNull()
  })

  it('truncates over-long string fields to FIELD_LIMITS', () => {
    const parsed = parseIngestPayload({
      appSlug: 'rps',
      message: 'm'.repeat(FIELD_LIMITS.message + 100),
      name: 'n'.repeat(FIELD_LIMITS.name + 50),
      stack: 's'.repeat(FIELD_LIMITS.stack + 100),
      url: 'u'.repeat(FIELD_LIMITS.url + 50),
      component: 'c'.repeat(FIELD_LIMITS.component + 50),
      releaseSha: 'r'.repeat(FIELD_LIMITS.releaseSha + 10)
    })
    expect(parsed?.message.length).toBe(FIELD_LIMITS.message)
    expect(parsed?.name?.length).toBe(FIELD_LIMITS.name)
    expect(parsed?.stack?.length).toBe(FIELD_LIMITS.stack)
    expect(parsed?.url?.length).toBe(FIELD_LIMITS.url)
    expect(parsed?.component?.length).toBe(FIELD_LIMITS.component)
    expect(parsed?.releaseSha?.length).toBe(FIELD_LIMITS.releaseSha)
  })

  it('rejects unknown level, environment and source values', () => {
    expect(
      parseIngestPayload({ appSlug: 'rps', message: 'x', level: 'info' })
    ).toBeNull()
    expect(
      parseIngestPayload({
        appSlug: 'rps',
        message: 'x',
        environment: 'staging'
      })
    ).toBeNull()
    expect(
      parseIngestPayload({ appSlug: 'rps', message: 'x', source: 'browser' })
    ).toBeNull()
  })

  it('drops a context whose JSON exceeds 4096 characters', () => {
    const parsed = parseIngestPayload({
      appSlug: 'rps',
      message: 'x',
      context: { big: 'a'.repeat(5000) }
    })
    expect(parsed).not.toBeNull()
    expect(parsed?.context).toBeUndefined()
  })

  it('drops a context that cannot be serialized', () => {
    const parsed = parseIngestPayload({
      appSlug: 'rps',
      message: 'x',
      context: { count: BigInt(1) }
    })
    expect(parsed).not.toBeNull()
    expect(parsed?.context).toBeUndefined()
  })

  it('rejects a string context', () => {
    expect(
      parseIngestPayload({
        appSlug: 'rps',
        message: 'x',
        context: 'not-an-object'
      })
    ).toBeNull()
  })

  it('returns null for null, array, string and undefined bodies', () => {
    expect(parseIngestPayload(null)).toBeNull()
    expect(parseIngestPayload([])).toBeNull()
    expect(parseIngestPayload('text')).toBeNull()
    expect(parseIngestPayload(undefined)).toBeNull()
  })

  it('strips unknown top-level keys', () => {
    const parsed = parseIngestPayload({
      appSlug: 'rps',
      message: 'x',
      extra: 'ignored'
    })
    expect(parsed).not.toBeNull()
    expect('extra' in (parsed as Record<string, unknown>)).toBe(false)
  })
})
