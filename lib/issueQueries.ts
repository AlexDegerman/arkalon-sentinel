import 'server-only'
import { z } from 'zod'
import { MAX_PAGE, PAGE_SIZE } from '@/constants/limits'
import { pool } from '@/lib/db'
import { getAllowedApps } from '@/lib/env'
import { ISSUE_STATUSES } from '@/types/issue'
import type {
  EventSource,
  IssueEnvironment,
  IssueLevel,
  IssueRow,
  IssueStatus
} from '@/types/issue'

export type ListStatus = IssueStatus | 'all'

export type ListParams = {
  status: ListStatus
  app: string | undefined
  page: number
}

export type StatusCounts = Record<ListStatus, number>

export type IssueListItem = {
  id: string
  title: string
  level: IssueLevel
  status: IssueStatus
  appSlug: string
  eventCount: string
  lastSeen: string
}

export type IssueDetail = {
  id: string
  title: string
  level: IssueLevel
  status: IssueStatus
  appSlug: string
  environment: IssueEnvironment
  source: EventSource
  eventCount: string
  firstSeen: string
  lastSeen: string
  alertStep: number
  alertCooldownUntil: string | null
  message: string
  stack: string | null
  component: string | null
  url: string | null
  release: string | null
}

type ListRow = Pick<
  IssueRow,
  'id' | 'title' | 'level' | 'status' | 'app_slug' | 'event_count' | 'last_seen'
>

type DetailRow = Pick<
  IssueRow,
  | 'id'
  | 'title'
  | 'level'
  | 'status'
  | 'app_slug'
  | 'environment'
  | 'last_source'
  | 'event_count'
  | 'first_seen'
  | 'last_seen'
  | 'alert_step'
  | 'alert_cooldown_until'
  | 'last_message'
  | 'last_stack'
  | 'last_component'
  | 'last_url'
  | 'last_release'
>

const DEFAULT_STATUS: ListStatus = 'unresolved'

export function parseListParams(
  raw: Record<string, string | string[] | undefined>
): ListParams {
  const allowed = getAllowedApps()
  const schema = z.object({
    status: z.enum([...ISSUE_STATUSES, 'all']).catch(DEFAULT_STATUS),
    app: z
      .string()
      .refine((slug) => allowed.includes(slug))
      .optional()
      .catch(undefined),
    page: z.coerce.number().int().min(1).max(MAX_PAGE).catch(1)
  })
  const { status, app, page } = schema.parse(raw)
  return { status, app, page }
}

export function listHref(params: ListParams): string {
  const query = new URLSearchParams()
  if (params.status !== DEFAULT_STATUS) query.set('status', params.status)
  if (params.app) query.set('app', params.app)
  if (params.page > 1) query.set('page', String(params.page))
  const text = query.toString()
  return text ? `/?${text}` : '/'
}

export async function getStatusCounts(): Promise<StatusCounts> {
  const { rows } = await pool.query<{ status: IssueStatus; count: number }>(
    `
    SELECT
      status,
      COUNT(*)::int AS count
    FROM issues
    GROUP BY status
    `
  )
  const counts: StatusCounts = {
    unresolved: 0,
    resolved: 0,
    ignored: 0,
    all: 0
  }
  for (const row of rows) {
    counts[row.status] = row.count
    counts.all += row.count
  }
  return counts
}

export async function listIssues(
  params: ListParams
): Promise<{ items: IssueListItem[]; hasNext: boolean }> {
  const conditions: string[] = []
  const values: (string | number)[] = []

  if (params.status !== 'all') {
    values.push(params.status)
    conditions.push(`status = $${values.length}`)
  }
  if (params.app) {
    values.push(params.app)
    conditions.push(`app_slug = $${values.length}`)
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  values.push(PAGE_SIZE + 1, (params.page - 1) * PAGE_SIZE)

  const { rows } = await pool.query<ListRow>(
    `
    SELECT
      id,
      title,
      level,
      status,
      app_slug,
      event_count,
      last_seen
    FROM issues
    ${where}
    ORDER BY last_seen DESC, id
    LIMIT $${values.length - 1}
    OFFSET $${values.length}
    `,
    values
  )

  return {
    items: rows.slice(0, PAGE_SIZE).map((row) => ({
      id: row.id,
      title: row.title,
      level: row.level,
      status: row.status,
      appSlug: row.app_slug,
      eventCount: row.event_count,
      lastSeen: row.last_seen.toISOString()
    })),
    hasNext: rows.length > PAGE_SIZE
  }
}

export async function getIssue(id: string): Promise<IssueDetail | null> {
  if (!z.uuid().safeParse(id).success) return null

  const { rows } = await pool.query<DetailRow>(
    `
    SELECT
      id,
      title,
      level,
      status,
      app_slug,
      environment,
      last_source,
      event_count,
      first_seen,
      last_seen,
      alert_step,
      alert_cooldown_until,
      last_message,
      last_stack,
      last_component,
      last_url,
      last_release
    FROM issues
    WHERE id = $1
    `,
    [id]
  )
  const row = rows[0]
  if (!row) return null

  return {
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
    alertCooldownUntil: row.alert_cooldown_until?.toISOString() ?? null,
    message: row.last_message,
    stack: row.last_stack,
    component: row.last_component,
    url: row.last_url,
    release: row.last_release
  }
}
