import { describe, expect, it } from 'vitest'
import { contextSecrets, scrubText, scrubUrl } from '@/lib/scrub'

describe('scrub', () => {
  it('masks IPv4 addresses with [ip]', () => {
    expect(scrubText('from 203.0.113.9')).toBe('from [ip]')
  })

  it('leaves invalid IPv4 octets and three-part versions alone', () => {
    expect(scrubText('999.1.1.1 and 1.2.3')).toBe('999.1.1.1 and 1.2.3')
  })

  it('masks IPv6 addresses with [ip]', () => {
    expect(scrubText('::1 and 2001:db8::8a2e:370:7334')).toBe('[ip] and [ip]')
  })

  it('leaves clock times, C++ scope and file positions alone', () => {
    expect(scrubText('12:30:00 Foo::bar file.ts:10:5')).toBe(
      '12:30:00 Foo::bar file.ts:10:5'
    )
  })

  it('keeps a trailing period after an IPv6 address', () => {
    expect(scrubText('from ::1.')).toBe('from [ip].')
  })

  it('masks Bearer tokens', () => {
    expect(scrubText('Bearer abc.def_123+45/6=')).toBe('Bearer [token]')
  })

  it('redacts Authorization, Cookie and Set-Cookie headers to end of line', () => {
    expect(scrubText('Cookie: a=1; b=2\nnext')).toBe('Cookie=[redacted]\nnext')
    expect(scrubText('Authorization: Basic xyz\nnext')).toBe(
      'Authorization=[redacted]\nnext'
    )
    expect(scrubText('Set-Cookie=sid=123; HttpOnly\nnext')).toBe(
      'Set-Cookie=[redacted]\nnext'
    )
  })

  it('redacts sensitive key-value pairs including quoted values', () => {
    expect(scrubText('password=hunter2')).toBe('password=[redacted]')
    expect(scrubText('secret=xyz')).toBe('secret=[redacted]')
    expect(scrubText('token: "abc def"')).toBe('token=[redacted]')
    expect(scrubText("session='abc'")).toBe('session=[redacted]')
    expect(scrubText('x-internal-secret: s3cr3t')).toBe(
      'x-internal-secret=[redacted]'
    )
    expect(scrubText('x-admin-key=adm1n')).toBe('x-admin-key=[redacted]')
  })

  it('does not match sensitive keys inside longer words', () => {
    expect(scrubText('mytoken=abc sessionId=abc')).toBe(
      'mytoken=abc sessionId=abc'
    )
  })

  it('masks recovery codes', () => {
    expect(scrubText('code ALPHA-BRAVO-4821 used')).toBe(
      'code [recovery-code] used'
    )
  })

  it('masks postgres and postgresql connection strings', () => {
    expect(scrubText('postgres://u:p@host:5432/db')).toBe('[connection-string]')
    expect(scrubText('postgresql://u:p@host:5432/db?ssl=true')).toBe(
      '[connection-string]'
    )
  })

  it('replaces every occurrence of extra secrets', () => {
    expect(
      scrubText('first supersecret second supersecret', ['supersecret'])
    ).toBe('first [redacted] second [redacted]')
  })

  it('scrubUrl removes query and fragment, scrubs path and applies extra secrets', () => {
    expect(scrubUrl('/reset/supersecret1?a=1#b', ['supersecret1'])).toBe(
      '/reset/[redacted]'
    )
  })

  it('contextSecrets extracts string values >= 6 chars under sensitive keys', () => {
    expect(contextSecrets(undefined)).toEqual([])
    expect(
      contextSecrets({
        userToken: 'tok-123456',
        Authorization: 'Basic abcdef',
        shortToken: '12345',
        numSecret: 1234567,
        username: 'alice_long_name'
      })
    ).toEqual(['tok-123456', 'Basic abcdef'])
  })

  it('is idempotent', () => {
    const raw =
      'from 203.0.113.9 Bearer tok123 postgres://u:p@h/d ALPHA-BRAVO-4821 secret=abc myval123'
    const once = scrubText(raw, ['myval123'])
    const twice = scrubText(once, ['myval123'])
    expect(twice).toBe(once)
  })
})
