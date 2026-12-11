import type { EventSource, IssueEnvironment, IssueLevel } from '@/types/issue'

export type IngestPayload = {
  appSlug: string
  message: string
  environment: IssueEnvironment
  level: IssueLevel
  source: EventSource
  name?: string
  stack?: string
  url?: string
  component?: string
  releaseSha?: string
  context?: Record<string, unknown>
}

export type IngestErrorCode =
  | 'unauthorized'
  | 'invalid_payload'
  | 'rate_limited'
  | 'internal_error'

export type IngestResponseBody =
  | {
      success: true
      issueId: string
      createdIssue: boolean
      alertSent: boolean
    }
  | { success: false; error: IngestErrorCode }
