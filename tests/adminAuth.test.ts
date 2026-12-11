import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ADMIN_COOKIE,
  expectedCookieValue,
  isValidCookieValue,
  requireAdmin,
  safeNextPath
} from '@/lib/adminAuth'

const { cookies, redirect } = vi.hoisted(() => ({
  cookies: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  })
}))

vi.mock('next/headers', () => ({ cookies }))
vi.mock('next/navigation', () => ({ redirect }))

describe('adminAuth', () => {
  beforeEach(() => {
    vi.stubEnv('SENTINEL_ADMIN_KEY', 'test-admin-key')
    cookies.mockReset()
    redirect.mockClear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('expectedCookieValue equals HMAC-SHA256 of sentinel-admin-v1 and omits the key', () => {
    const expected = createHmac('sha256', 'test-admin-key')
      .update('sentinel-admin-v1')
      .digest('hex')
    const value = expectedCookieValue()
    expect(value).toBe(expected)
    expect(value).not.toContain('test-admin-key')
  })

  it('changes expectedCookieValue when the admin key rotates', () => {
    const first = expectedCookieValue()
    vi.stubEnv('SENTINEL_ADMIN_KEY', 'rotated-key')
    expect(expectedCookieValue()).not.toBe(first)
  })

  it('isValidCookieValue validates matching, missing, wrong and different-length values', () => {
    expect(isValidCookieValue(expectedCookieValue())).toBe(true)
    expect(isValidCookieValue(undefined)).toBe(false)
    expect(isValidCookieValue('a'.repeat(64))).toBe(false)
    expect(isValidCookieValue('short')).toBe(false)
  })

  it('safeNextPath keeps a same-site path with a query', () => {
    expect(safeNextPath('/issues/abc?x=1')).toBe('/issues/abc?x=1')
  })

  it('safeNextPath rejects unsafe or invalid paths', () => {
    expect(safeNextPath(123)).toBe('/')
    expect(safeNextPath('')).toBe('/')
    expect(safeNextPath('https://evil.test')).toBe('/')
    expect(safeNextPath('//evil.test')).toBe('/')
    expect(safeNextPath('/\\evil.test')).toBe('/')
    expect(safeNextPath('/login')).toBe('/')
    expect(safeNextPath('/login?next=/')).toBe('/')
    expect(safeNextPath('/a\r\nb')).toBe('/')
    expect(safeNextPath(`/${'a'.repeat(512)}`)).toBe('/')
  })

  it('requireAdmin resolves with a valid cookie', async () => {
    cookies.mockResolvedValue({
      get: (name: string) =>
        name === ADMIN_COOKIE ? { value: expectedCookieValue() } : undefined
    })
    await expect(requireAdmin()).resolves.toBeUndefined()
  })

  it('requireAdmin redirects to /login without a cookie or with a wrong one', async () => {
    cookies.mockResolvedValue({ get: () => undefined })
    await expect(requireAdmin()).rejects.toThrow('REDIRECT:/login')

    cookies.mockResolvedValue({ get: () => ({ value: 'wrong' }) })
    await expect(requireAdmin()).rejects.toThrow('REDIRECT:/login')
  })
})
