import { beforeEach, describe, expect, it, vi } from 'vitest'
import { upsertIssue } from '@/lib/issues'

const { query } = vi.hoisted(() => ({ query: vi.fn() }))
vi.mock('@/lib/db', () => ({ pool: { query } }))

describe('issues', () => {
  beforeEach(() => {
    query.mockReset()
  })

  it('upsertIssue passes the 11 values in column order', async () => {
    query.mockResolvedValue({
      rows: [
        { id: 'id-1', status: 'unresolved', event_count: '1', created: true }
      ]
    })

    await upsertIssue({
      appSlug: 'rps',
      environment: 'production',
      fingerprint: 'fp-1',
      title: 'Error: boom',
      level: 'error',
      source: 'app',
      message: 'boom',
      stack: 'stack-trace',
      component: 'worker',
      url: 'https://rps.test',
      releaseSha: 'abc1234'
    })

    expect(query).toHaveBeenCalledTimes(1)
    expect(query.mock.calls[0][1]).toEqual([
      'rps',
      'production',
      'fp-1',
      'Error: boom',
      'error',
      'app',
      'boom',
      'stack-trace',
      'worker',
      'https://rps.test',
      'abc1234'
    ])
  })

  it('returns the first row including created', async () => {
    const row = {
      id: 'id-2',
      status: 'unresolved',
      event_count: '5',
      created: false
    }
    query.mockResolvedValue({ rows: [row] })

    const res = await upsertIssue({
      appSlug: 'rps',
      environment: 'production',
      fingerprint: 'fp-2',
      title: 'Error: boom',
      level: 'error',
      source: 'app',
      message: 'boom',
      stack: null,
      component: null,
      url: null,
      releaseSha: null
    })

    expect(res).toEqual(row)
  })
})
