import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getIssue,
  getStatusCounts,
  listHref,
  listIssues,
  parseListParams
} from '@/lib/issueQueries'
import { makeIssueRow } from '@/tests/fixtures'

const { query } = vi.hoisted(() => ({ query: vi.fn() }))
vi.mock('@/lib/db', () => ({ pool: { query } }))

describe('issueQueries', () => {
  beforeEach(() => {
    vi.stubEnv('ALLOWED_APPS', 'network,daily,rps,labs,nexus,ops')
    query.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('parseListParams({}) returns default params', () => {
    expect(parseListParams({})).toEqual({
      status: 'unresolved',
      app: undefined,
      page: 1
    })
  })

  it('parseListParams accepts valid status, app and page', () => {
    expect(
      parseListParams({ status: 'resolved', app: 'rps', page: '3' })
    ).toEqual({
      status: 'resolved',
      app: 'rps',
      page: 3
    })
  })

  it('parseListParams falls back invalid values individually', () => {
    expect(parseListParams({ status: 'bogus', app: 'rps', page: '2' })).toEqual(
      {
        status: 'unresolved',
        app: 'rps',
        page: 2
      }
    )
    expect(
      parseListParams({ status: 'all', app: 'unknown', page: '2' })
    ).toEqual({
      status: 'all',
      app: undefined,
      page: 2
    })
    for (const bad of ['0', '1001', 'abc', '1.5']) {
      expect(parseListParams({ page: bad }).page).toBe(1)
    }
  })

  it('parseListParams falls back array values to defaults', () => {
    expect(
      parseListParams({
        status: ['resolved', 'all'],
        app: ['rps'],
        page: ['2', '3']
      })
    ).toEqual({
      status: 'unresolved',
      app: undefined,
      page: 1
    })
  })

  it('listHref returns / for defaults and query string otherwise', () => {
    expect(listHref({ status: 'unresolved', app: undefined, page: 1 })).toBe(
      '/'
    )
    expect(listHref({ status: 'all', app: 'rps', page: 2 })).toBe(
      '/?status=all&app=rps&page=2'
    )
  })

  it('getStatusCounts fills missing statuses with 0 and sums all', async () => {
    query.mockResolvedValue({
      rows: [
        { status: 'unresolved', count: 4 },
        { status: 'ignored', count: 2 }
      ]
    })
    expect(await getStatusCounts()).toEqual({
      unresolved: 4,
      resolved: 0,
      ignored: 2,
      all: 6
    })
  })

  it('listIssues builds parameters in order for filters and pagination', async () => {
    query.mockResolvedValue({ rows: [] })

    await listIssues({ status: 'unresolved', app: undefined, page: 1 })
    expect(query.mock.calls[0][1]).toEqual(['unresolved', 51, 0])

    await listIssues({ status: 'all', app: 'rps', page: 2 })
    expect(query.mock.calls[1][1]).toEqual(['rps', 51, 50])

    await listIssues({ status: 'all', app: undefined, page: 1 })
    expect(query.mock.calls[2][0]).not.toContain('WHERE')
    expect(query.mock.calls[2][1]).toEqual([51, 0])
  })

  it('listIssues sets hasNext based on 51 vs 50 rows', async () => {
    const row = makeIssueRow()
    query.mockResolvedValueOnce({ rows: Array(51).fill(row) })
    const more = await listIssues({
      status: 'unresolved',
      app: undefined,
      page: 1
    })
    expect(more.items).toHaveLength(50)
    expect(more.hasNext).toBe(true)

    query.mockResolvedValueOnce({ rows: Array(50).fill(row) })
    const exact = await listIssues({
      status: 'unresolved',
      app: undefined,
      page: 1
    })
    expect(exact.items).toHaveLength(50)
    expect(exact.hasNext).toBe(false)
  })

  it('listIssues maps rows to IssueListItem with ISO lastSeen and string eventCount', async () => {
    const row = makeIssueRow({
      event_count: '42',
      last_seen: new Date('2026-12-11T15:04:00.000Z')
    })
    query.mockResolvedValue({ rows: [row] })

    const res = await listIssues({
      status: 'unresolved',
      app: undefined,
      page: 1
    })
    expect(res.items[0]).toEqual({
      id: row.id,
      title: row.title,
      level: row.level,
      status: row.status,
      appSlug: row.app_slug,
      eventCount: '42',
      lastSeen: '2026-12-11T15:04:00.000Z'
    })
  })

  it('getIssue returns null for an invalid UUID without querying', async () => {
    expect(await getIssue('not-a-uuid')).toBeNull()
    expect(query).not.toHaveBeenCalled()
  })

  it('getIssue returns null when no row is found', async () => {
    query.mockResolvedValue({ rows: [] })
    expect(await getIssue('8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04')).toBeNull()
  })

  it('getIssue maps a row to IssueDetail preserving null alertCooldownUntil', async () => {
    const row = makeIssueRow({
      alert_cooldown_until: null,
      last_stack: 'at a.ts',
      last_component: 'worker',
      last_url: 'https://rps.test',
      last_release: 'sha1'
    })
    query.mockResolvedValue({ rows: [row] })

    const detail = await getIssue(row.id)
    expect(detail).toEqual({
      id: row.id,
      title: row.title,
      level: row.level,
      status: row.status,
      appSlug: row.app_slug,
      environment: row.environment,
      source: row.last_source,
      eventCount: row.event_count,
      firstSeen: row.first_seen.toISOString(),
      lastSeen: row.last_seen.toISOString(),
      alertStep: row.alert_step,
      alertCooldownUntil: null,
      message: row.last_message,
      stack: 'at a.ts',
      component: 'worker',
      url: 'https://rps.test',
      release: 'sha1'
    })
  })
})
