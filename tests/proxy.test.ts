import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ADMIN_COOKIE, expectedCookieValue } from '@/lib/adminAuth'
import { config, proxy } from '@/proxy'

describe('proxy', () => {
  beforeEach(() => {
    vi.stubEnv('SENTINEL_ADMIN_KEY', 'test-admin-key')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('passes through when a valid cookie is present', () => {
    const req = new NextRequest('https://sentinel.test/', {
      headers: { cookie: `${ADMIN_COOKIE}=${expectedCookieValue()}` }
    })
    const res = proxy(req)
    expect(res.headers.get('x-middleware-next')).toBe('1')
  })

  it('redirects / without a cookie to /login with no next param', () => {
    const req = new NextRequest('https://sentinel.test/')
    const res = proxy(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('https://sentinel.test/login')
  })

  it('redirects /issues/abc?x=1 without a cookie to /login with next param', () => {
    const req = new NextRequest('https://sentinel.test/issues/abc?x=1')
    const res = proxy(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe(
      'https://sentinel.test/login?next=%2Fissues%2Fabc%3Fx%3D1'
    )
  })

  it('redirects to /login when cookie is wrong', () => {
    const req = new NextRequest('https://sentinel.test/', {
      headers: { cookie: `${ADMIN_COOKIE}=wrong` }
    })
    const res = proxy(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('https://sentinel.test/login')
  })

  it('config.matcher excludes public and internal routes and includes app routes', () => {
    const re = new RegExp(`^${config.matcher[0]}$`)
    expect(re.test('/login')).toBe(false)
    expect(re.test('/api/health')).toBe(false)
    expect(re.test('/api/internal/ingest')).toBe(false)
    expect(re.test('/_next/static/x')).toBe(false)
    expect(re.test('/favicon.ico')).toBe(false)
    expect(re.test('/')).toBe(true)
    expect(re.test('/issues/abc')).toBe(true)
  })
})
