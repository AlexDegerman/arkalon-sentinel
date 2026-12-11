import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getAdminKey,
  getAllowedApps,
  getDiscordWebhookUrl,
  getInternalSecret,
  getPublicUrl
} from '@/lib/env'

describe('env', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('throws an error naming the missing variable when unset', () => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', '')
    vi.stubEnv('SENTINEL_ADMIN_KEY', '')
    vi.stubEnv('DISCORD_WEBHOOK_URL', '')
    vi.stubEnv('SENTINEL_PUBLIC_URL', '')
    vi.stubEnv('ALLOWED_APPS', '')

    expect(() => getInternalSecret()).toThrow('INTERNAL_SERVICE_SECRET')
    expect(() => getAdminKey()).toThrow('SENTINEL_ADMIN_KEY')
    expect(() => getDiscordWebhookUrl()).toThrow('DISCORD_WEBHOOK_URL')
    expect(() => getPublicUrl()).toThrow('SENTINEL_PUBLIC_URL')
    expect(() => getAllowedApps()).toThrow('ALLOWED_APPS')
  })

  it('getAllowedApps splits on commas, trims and drops empty entries', () => {
    vi.stubEnv('ALLOWED_APPS', ' rps, daily,,ops ')
    expect(getAllowedApps()).toEqual(['rps', 'daily', 'ops'])
  })

  it('returns configured values when set', () => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', 'test-secret')
    vi.stubEnv('SENTINEL_ADMIN_KEY', 'test-admin-key')
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.test/webhook')
    vi.stubEnv('SENTINEL_PUBLIC_URL', 'https://sentinel.test/')
    vi.stubEnv('ALLOWED_APPS', 'rps,daily')

    expect(getInternalSecret()).toBe('test-secret')
    expect(getAdminKey()).toBe('test-admin-key')
    expect(getDiscordWebhookUrl()).toBe('https://discord.test/webhook')
    expect(getPublicUrl()).toBe('https://sentinel.test/')
    expect(getAllowedApps()).toEqual(['rps', 'daily'])
  })
})
