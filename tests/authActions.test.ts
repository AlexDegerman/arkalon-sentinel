import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { login, logout } from '@/app/actions/auth'
import { ADMIN_COOKIE_MAX_AGE_SECONDS } from '@/constants/limits'
import { ADMIN_COOKIE, expectedCookieValue } from '@/lib/adminAuth'

const { cookies, redirect } = vi.hoisted(() => ({
  cookies: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  })
}))

vi.mock('next/headers', () => ({ cookies }))
vi.mock('next/navigation', () => ({ redirect }))

function makeForm(entries: Record<string, string>): FormData {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) fd.set(k, v)
  return fd
}

describe('auth actions', () => {
  const cookieStore = {
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn()
  }

  beforeEach(() => {
    vi.stubEnv('SENTINEL_ADMIN_KEY', 'test-admin-key')
    delete (globalThis as unknown as { sentinelLoginWindow?: unknown })
      .sentinelLoginWindow
    cookieStore.get.mockReset()
    cookieStore.set.mockReset()
    cookieStore.delete.mockReset()
    cookies.mockResolvedValue(cookieStore)
    redirect.mockClear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('sets signed cookie and redirects to / on valid key', async () => {
    await expect(
      login(makeForm({ key: 'test-admin-key', next: '/' }))
    ).rejects.toThrow('REDIRECT:/')

    expect(cookieStore.set).toHaveBeenCalledWith(
      ADMIN_COOKIE,
      expectedCookieValue(),
      {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/',
        maxAge: ADMIN_COOKIE_MAX_AGE_SECONDS
      }
    )
  })

  it('redirects to safe next path on valid key', async () => {
    await expect(
      login(makeForm({ key: 'test-admin-key', next: '/issues/abc' }))
    ).rejects.toThrow('REDIRECT:/issues/abc')
  })

  it('redirects to / when next path is unsafe', async () => {
    await expect(
      login(makeForm({ key: 'test-admin-key', next: '//evil.test' }))
    ).rejects.toThrow('REDIRECT:/')
  })

  it('redirects with error=invalid and sets no cookie on wrong key', async () => {
    await expect(
      login(makeForm({ key: 'wrong-key', next: '/' }))
    ).rejects.toThrow('REDIRECT:/login?error=invalid')
    expect(cookieStore.set).not.toHaveBeenCalled()
  })

  it('preserves a safe next path on wrong key', async () => {
    await expect(
      login(makeForm({ key: 'wrong-key', next: '/issues/abc' }))
    ).rejects.toThrow('REDIRECT:/login?error=invalid&next=%2Fissues%2Fabc')
  })

  it('treats missing key and key over 256 characters as invalid', async () => {
    await expect(login(makeForm({ next: '/' }))).rejects.toThrow(
      'REDIRECT:/login?error=invalid'
    )
    await expect(
      login(makeForm({ key: 'a'.repeat(257), next: '/' }))
    ).rejects.toThrow('REDIRECT:/login?error=invalid')
  })

  it('rate-limits even the correct key after 20 failures in a minute', async () => {
    for (let i = 0; i < 20; i++) {
      await expect(
        login(makeForm({ key: 'wrong', next: '/' }))
      ).rejects.toThrow('REDIRECT:/login?error=invalid')
    }
    await expect(
      login(makeForm({ key: 'test-admin-key', next: '/' }))
    ).rejects.toThrow('REDIRECT:/login?error=rate')
  })

  it('logout deletes cookie and redirects to /login with valid cookie', async () => {
    cookieStore.get.mockReturnValue({ value: expectedCookieValue() })
    await expect(logout()).rejects.toThrow('REDIRECT:/login')
    expect(cookieStore.delete).toHaveBeenCalledWith(ADMIN_COOKIE)
  })

  it('logout redirects to /login without deleting when cookie is invalid', async () => {
    cookieStore.get.mockReturnValue(undefined)
    await expect(logout()).rejects.toThrow('REDIRECT:/login')
    expect(cookieStore.delete).not.toHaveBeenCalled()
  })
})
