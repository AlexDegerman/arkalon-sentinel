import { describe, expect, it } from 'vitest'
import {
  buildTitle,
  fingerprint,
  normalize,
  topFrames
} from '@/lib/fingerprint'

describe('fingerprint', () => {
  it('strips query strings and fragments', () => {
    expect(normalize('GET /a?x=1#y')).toBe('GET /a')
  })

  it('replaces UUIDs in any case with <uuid>', () => {
    expect(
      normalize(
        'user 8C1F3E2A-4B7D-4E19-9A3C-2D6F5B8E1A04 and 8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04'
      )
    ).toBe('user <uuid> and <uuid>')
  })

  it('replaces ISO timestamps with <ts>', () => {
    expect(normalize('failed at 2026-12-11T15:04:22.060Z')).toBe(
      'failed at <ts>'
    )
  })

  it('replaces hex runs of 8 or more characters with <hex>', () => {
    expect(normalize('commit deadbeef12 failed')).toBe('commit <hex> failed')
  })

  it('replaces words of 8 or more characters containing a digit with <id>', () => {
    expect(normalize('bad user12345xyz record')).toBe('bad <id> record')
  })

  it('replaces remaining digit runs with <n>', () => {
    expect(normalize('status 503')).toBe('status <n>')
    expect(normalize('save_v2')).toBe('save_v<n>')
  })

  it('collapses whitespace, trims and cuts to 300 characters', () => {
    const out = normalize(`  a   b  ${'z'.repeat(400)}`)
    expect(out.length).toBe(300)
    expect(out.startsWith('a b ')).toBe(true)
  })

  it('keeps the first three app frames and skips node_modules and node:internal', () => {
    const stack = [
      'Error: boom',
      '    at nodeFn (node:internal/process:10:5)',
      '    at one (/app/a.ts:1:1)',
      '    at lib (/app/node_modules/pkg/index.js:2:2)',
      '    at two (/app/b.ts:3:3)',
      '    at three (/app/c.ts:4:4)',
      '    at four (/app/d.ts:5:5)'
    ].join('\n')

    expect(topFrames(stack)).toEqual([
      'at one (a.ts)',
      'at two (b.ts)',
      'at three (c.ts)'
    ])
  })

  it('strips directories and line and column numbers', () => {
    const stack = '    at submitResult (/app/src/lib/submitResult.ts:42:13)'
    expect(topFrames(stack)).toEqual(['at submitResult (submitResult.ts)'])
  })

  it('ignores non-frame lines and returns [] for an undefined stack', () => {
    expect(topFrames(undefined)).toEqual([])
    expect(topFrames('TypeError: bad\nsome detail')).toEqual([])
  })

  it('returns 64 lowercase hex characters and is deterministic', () => {
    const input = {
      appSlug: 'rps',
      environment: 'production',
      name: 'TypeError',
      message: 'boom',
      stack: '    at run (/app/run.ts:1:2)'
    }
    const a = fingerprint(input)
    const b = fingerprint(input)
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(a).toBe(b)
  })

  it('gives the same fingerprint for different UUIDs, numbers and line numbers', () => {
    const a = fingerprint({
      appSlug: 'rps',
      environment: 'production',
      name: 'Error',
      message: 'user 8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04 failed 500',
      stack: '    at run (/app/run.ts:10:2)'
    })
    const b = fingerprint({
      appSlug: 'rps',
      environment: 'production',
      name: 'Error',
      message: 'user 11111111-2222-4333-8444-555555555555 failed 503',
      stack: '    at run (/app/run.ts:99:14)'
    })
    expect(a).toBe(b)
  })

  it('gives a different fingerprint for a different app slug, environment, name or top frame', () => {
    const base = {
      appSlug: 'rps',
      environment: 'production',
      name: 'Error',
      message: 'boom',
      stack: '    at one (/app/a.ts:1:1)'
    }
    const baseFp = fingerprint(base)
    expect(fingerprint({ ...base, appSlug: 'daily' })).not.toBe(baseFp)
    expect(fingerprint({ ...base, environment: 'development' })).not.toBe(
      baseFp
    )
    expect(fingerprint({ ...base, name: 'TypeError' })).not.toBe(baseFp)
    expect(
      fingerprint({ ...base, stack: '    at two (/app/b.ts:1:1)' })
    ).not.toBe(baseFp)
  })

  it('builds title with or without name and cuts to 512 characters', () => {
    expect(buildTitle('TypeError', 'bad 123')).toBe('TypeError: bad <n>')
    expect(buildTitle(undefined, 'bad 123')).toBe('bad <n>')
    expect(buildTitle('N'.repeat(300), 'M'.repeat(300)).length).toBe(512)
  })
})
