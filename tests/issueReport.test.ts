import { describe, expect, it } from 'vitest'
import { APP_CONTEXTS, FALLBACK_APP_CONTEXT } from '@/constants/apps'
import { buildIssueReport } from '@/lib/issueReport'
import { makeIssueDetail } from '@/tests/fixtures'

describe('issueReport', () => {
  it('starts with header and includes core issue metadata', () => {
    const report = buildIssueReport(makeIssueDetail({ eventCount: '7' }))
    expect(report.startsWith('Error report from Arkalon Sentinel')).toBe(true)
    expect(report).toContain(
      'Title: TypeError: Cannot read properties of undefined'
    )
    expect(report).toContain('App: rps (production)')
    expect(report).toContain('Level: error')
    expect(report).toContain('Source: app')
    expect(report).toContain('Occurrences: 7')
    expect(report).toContain('First seen: 2026-12-10T10:00:00.000Z')
    expect(report).toContain('Last seen: 2026-12-11T15:04:00.000Z')
  })

  it('includes Component, URL and Release lines only when present', () => {
    const without = buildIssueReport(makeIssueDetail())
    expect(without).not.toContain('Component:')
    expect(without).not.toContain('URL:')
    expect(without).not.toContain('Release:')

    const withAll = buildIssueReport(
      makeIssueDetail({
        component: 'worker',
        url: 'https://rps.test',
        release: 'abc123'
      })
    )
    expect(withAll).toContain('Component: worker')
    expect(withAll).toContain('URL: https://rps.test')
    expect(withAll).toContain('Release: abc123')
  })

  it('uses APP_CONTEXTS for known slugs and FALLBACK_APP_CONTEXT otherwise', () => {
    const known = buildIssueReport(makeIssueDetail({ appSlug: 'network' }))
    expect(known).toContain(
      `${APP_CONTEXTS.network.name}: ${APP_CONTEXTS.network.context}`
    )

    const unknown = buildIssueReport(makeIssueDetail({ appSlug: 'custom' }))
    expect(unknown).toContain(
      `${FALLBACK_APP_CONTEXT.name}: ${FALLBACK_APP_CONTEXT.context}`
    )
  })

  it('tailors the question by source and names the app', () => {
    const appReport = buildIssueReport(
      makeIssueDetail({ appSlug: 'daily', source: 'app', stack: 'at x.ts' })
    )
    const logReport = buildIssueReport(
      makeIssueDetail({ appSlug: 'daily', source: 'logwatch' })
    )
    const opsReport = buildIssueReport(
      makeIssueDetail({ appSlug: 'ops', source: 'ops' })
    )

    expect(appReport).toContain('thrown in the Arkalon Daily code')
    expect(appReport).toContain('message and stack')
    expect(logReport).toContain('host log watcher')
    expect(logReport).toContain('Arkalon Daily')
    expect(opsReport).toContain('script or cron job')
    expect(opsReport).toContain('VPS host operations')
  })

  it('includes Stack section only when stack is non-null', () => {
    expect(buildIssueReport(makeIssueDetail({ stack: null }))).not.toContain(
      'Stack:'
    )
    expect(
      buildIssueReport(makeIssueDetail({ stack: 'at a.ts:1:1' }))
    ).toContain('Stack:\nat a.ts:1:1')
  })

  it('applies a second scrub pass to stored text', () => {
    const report = buildIssueReport(
      makeIssueDetail({ message: 'failed from 203.0.113.9' })
    )
    expect(report).toContain('failed from [ip]')
    expect(report).not.toContain('203.0.113.9')
  })

  it('places the Question section last', () => {
    const report = buildIssueReport(makeIssueDetail({ stack: 'at a.ts' }))
    const stackIdx = report.indexOf('\nStack:\n')
    const questionIdx = report.indexOf('\nQuestion:\n')
    expect(questionIdx).toBeGreaterThan(stackIdx)
  })
})
