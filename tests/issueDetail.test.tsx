import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IssueDetailView } from '@/components/IssueDetail'
import { makeIssueDetail } from '@/tests/fixtures'

vi.mock('@/app/actions/issueStatus', () => ({
  setIssueStatus: vi.fn()
}))

describe('IssueDetailView', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-11T18:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows Resolve and Ignore for unresolved and Reopen for resolved and ignored', () => {
    const unresolved = renderToStaticMarkup(
      <IssueDetailView issue={makeIssueDetail({ status: 'unresolved' })} />
    )
    expect(unresolved).toContain('>Resolve</button>')
    expect(unresolved).toContain('>Ignore</button>')
    expect(unresolved).not.toContain('>Reopen</button>')

    const resolved = renderToStaticMarkup(
      <IssueDetailView issue={makeIssueDetail({ status: 'resolved' })} />
    )
    expect(resolved).toContain('>Reopen</button>')
    expect(resolved).not.toContain('>Resolve</button>')
    expect(resolved).not.toContain('>Ignore</button>')

    const ignored = renderToStaticMarkup(
      <IssueDetailView issue={makeIssueDetail({ status: 'ignored' })} />
    )
    expect(ignored).toContain('>Reopen</button>')
    expect(ignored).not.toContain('>Resolve</button>')
    expect(ignored).not.toContain('>Ignore</button>')
  })

  it('renders the Alerts line for all five alert states', () => {
    expect(
      renderToStaticMarkup(
        <IssueDetailView issue={makeIssueDetail({ status: 'ignored' })} />
      )
    ).toContain('muted while ignored')

    expect(
      renderToStaticMarkup(
        <IssueDetailView issue={makeIssueDetail({ status: 'resolved' })} />
      )
    ).toContain('next occurrence reopens and alerts as new')

    expect(
      renderToStaticMarkup(
        <IssueDetailView
          issue={makeIssueDetail({
            status: 'unresolved',
            alertStep: 3,
            alertCooldownUntil: '2026-12-12T03:24:00.000Z'
          })}
        />
      )
    ).toContain('step 3, next alert allowed after 2026-12-12 03:24 UTC')

    expect(
      renderToStaticMarkup(
        <IssueDetailView
          issue={makeIssueDetail({
            status: 'unresolved',
            alertStep: 3,
            alertCooldownUntil: '2026-12-11T17:00:00.000Z'
          })}
        />
      )
    ).toContain('step 3, next occurrence alerts')

    expect(
      renderToStaticMarkup(
        <IssueDetailView
          issue={makeIssueDetail({
            status: 'unresolved',
            alertCooldownUntil: null
          })}
        />
      )
    ).toContain('next occurrence alerts')
  })

  it('hides Stack when null and renders Component, URL and Release only when present', () => {
    const minimal = renderToStaticMarkup(
      <IssueDetailView issue={makeIssueDetail()} />
    )
    expect(minimal).not.toContain('Stack')
    expect(minimal).not.toContain('Component')
    expect(minimal).not.toContain('URL')
    expect(minimal).not.toContain('Release')

    const full = renderToStaticMarkup(
      <IssueDetailView
        issue={makeIssueDetail({
          stack: 'at run.ts:1:1',
          component: 'worker',
          url: 'https://rps.test',
          release: 'abc1234'
        })}
      />
    )
    expect(full).toContain('Stack')
    expect(full).toContain('at run.ts:1:1')
    expect(full).toContain('Component')
    expect(full).toContain('worker')
    expect(full).toContain('URL')
    expect(full).toContain('https://rps.test')
    expect(full).toContain('Release')
    expect(full).toContain('abc1234')
  })

  it('renders the Copy issue button', () => {
    const html = renderToStaticMarkup(
      <IssueDetailView issue={makeIssueDetail()} />
    )
    expect(html).toContain('Copy issue')
  })
})
