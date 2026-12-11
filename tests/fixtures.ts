import type { ClaimedAlert } from '@/lib/alert'
import type { IssueDetail, IssueListItem } from '@/lib/issueQueries'
import type { IssueRow } from '@/types/issue'

const DEFAULT_UUID = '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04'

export function makeIssueRow(overrides: Partial<IssueRow> = {}): IssueRow {
  return {
    id: DEFAULT_UUID,
    app_slug: 'rps',
    environment: 'production',
    fingerprint: 'a'.repeat(64),
    title: 'TypeError: Cannot read properties of undefined',
    level: 'error',
    status: 'unresolved',
    event_count: '1',
    first_seen: new Date('2026-12-10T10:00:00.000Z'),
    last_seen: new Date('2026-12-11T15:04:00.000Z'),
    alert_step: 1,
    alert_cooldown_until: new Date('2026-12-11T16:04:00.000Z'),
    last_alert_at: new Date('2026-12-11T15:04:00.000Z'),
    count_at_last_alert: '1',
    last_source: 'app',
    last_message: 'Cannot read properties of undefined',
    last_stack: null,
    last_component: null,
    last_url: null,
    last_release: null,
    ...overrides
  }
}

export function makeClaimedAlert(
  overrides: Partial<ClaimedAlert> = {}
): ClaimedAlert {
  return {
    ...makeIssueRow(),
    prev_count: '0',
    prev_alert: null,
    ...overrides
  }
}

export function makeIssueDetail(
  overrides: Partial<IssueDetail> = {}
): IssueDetail {
  return {
    id: DEFAULT_UUID,
    title: 'TypeError: Cannot read properties of undefined',
    level: 'error',
    status: 'unresolved',
    appSlug: 'rps',
    environment: 'production',
    source: 'app',
    eventCount: '1',
    firstSeen: '2026-12-10T10:00:00.000Z',
    lastSeen: '2026-12-11T15:04:00.000Z',
    alertStep: 1,
    alertCooldownUntil: '2026-12-11T16:04:00.000Z',
    message: 'Cannot read properties of undefined',
    stack: null,
    component: null,
    url: null,
    release: null,
    ...overrides
  }
}

export function makeIssueListItem(
  overrides: Partial<IssueListItem> = {}
): IssueListItem {
  return {
    id: DEFAULT_UUID,
    title: 'TypeError: Cannot read properties of undefined',
    level: 'error',
    status: 'unresolved',
    appSlug: 'rps',
    eventCount: '1',
    lastSeen: '2026-12-11T15:04:00.000Z',
    ...overrides
  }
}

export function makeIngestRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  const rawBody = typeof body === 'string' ? body : JSON.stringify(body)
  return new Request('http://localhost/api/internal/ingest', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-internal-secret': 'test-secret',
      ...headers
    },
    body: rawBody
  })
}
