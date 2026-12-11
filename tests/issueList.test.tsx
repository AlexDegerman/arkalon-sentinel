import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IssueList } from '@/components/IssueList'
import { makeIssueListItem } from '@/tests/fixtures'

describe('IssueList', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-11T18:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows listening empty state when no items and hasAny is false', () => {
    const html = renderToStaticMarkup(
      <IssueList
        items={[]}
        hasNext={false}
        hasAny={false}
        params={{ status: 'unresolved', app: undefined, page: 1 }}
      />
    )
    expect(html).toContain('No issues yet. Sentinel is listening.')
  })

  it('shows filtered empty state when no items and hasAny is true', () => {
    const html = renderToStaticMarkup(
      <IssueList
        items={[]}
        hasNext={false}
        hasAny={true}
        params={{ status: 'resolved', app: undefined, page: 1 }}
      />
    )
    expect(html).toContain('No issues here')
  })

  it('formats today lastSeen in UTC and earlier days as month and day', () => {
    const html = renderToStaticMarkup(
      <IssueList
        items={[
          makeIssueListItem({ lastSeen: '2026-12-11T15:04:00.000Z' }),
          makeIssueListItem({
            id: '11111111-2222-4333-8444-555555555555',
            lastSeen: '2026-12-09T10:00:00.000Z'
          })
        ]}
        hasNext={false}
        hasAny={true}
        params={{ status: 'unresolved', app: undefined, page: 1 }}
      />
    )
    expect(html).toContain('15:04 UTC')
    expect(html).toContain('Dec 9')
  })

  it('renders Newer and Older pagination links only when applicable', () => {
    const firstPage = renderToStaticMarkup(
      <IssueList
        items={[makeIssueListItem()]}
        hasNext={true}
        hasAny={true}
        params={{ status: 'all', app: 'rps', page: 1 }}
      />
    )
    expect(firstPage).not.toContain('Newer')
    expect(firstPage).toContain('Older')
    expect(firstPage).toContain('href="/?status=all&amp;app=rps&amp;page=2"')

    const middlePage = renderToStaticMarkup(
      <IssueList
        items={[makeIssueListItem()]}
        hasNext={false}
        hasAny={true}
        params={{ status: 'unresolved', app: undefined, page: 2 }}
      />
    )
    expect(middlePage).toContain('Newer')
    expect(middlePage).toContain('href="/"')
    expect(middlePage).not.toContain('Older')
  })

  it('links issue titles to /issues/<id>', () => {
    const item = makeIssueListItem({
      id: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04'
    })
    const html = renderToStaticMarkup(
      <IssueList
        items={[item]}
        hasNext={false}
        hasAny={true}
        params={{ status: 'unresolved', app: undefined, page: 1 }}
      />
    )
    expect(html).toContain(
      'href="/issues/8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04"'
    )
  })
})
