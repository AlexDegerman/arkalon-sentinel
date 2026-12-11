export const ISSUE_STATUSES = ['unresolved', 'resolved', 'ignored'] as const
export const ISSUE_LEVELS = ['error', 'fatal', 'warning'] as const
export const ISSUE_ENVIRONMENTS = ['production', 'development', 'test'] as const
export const EVENT_SOURCES = ['app', 'logwatch', 'ops'] as const

export type IssueStatus = (typeof ISSUE_STATUSES)[number]
export type IssueLevel = (typeof ISSUE_LEVELS)[number]
export type IssueEnvironment = (typeof ISSUE_ENVIRONMENTS)[number]
export type EventSource = (typeof EVENT_SOURCES)[number]

export type IssueRow = {
  id: string
  app_slug: string
  environment: IssueEnvironment
  fingerprint: string
  title: string
  level: IssueLevel
  status: IssueStatus
  event_count: string
  first_seen: Date
  last_seen: Date
  alert_step: number
  alert_cooldown_until: Date | null
  last_alert_at: Date | null
  count_at_last_alert: string
  last_source: EventSource
  last_message: string
  last_stack: string | null
  last_component: string | null
  last_url: string | null
  last_release: string | null
}
