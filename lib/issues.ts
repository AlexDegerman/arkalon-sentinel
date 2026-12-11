import 'server-only'
import { pool } from '@/lib/db'
import type {
  EventSource,
  IssueEnvironment,
  IssueLevel,
  IssueRow
} from '@/types/issue'

export type UpsertInput = {
  appSlug: string
  environment: IssueEnvironment
  fingerprint: string
  title: string
  level: IssueLevel
  source: EventSource
  message: string
  stack: string | null
  component: string | null
  url: string | null
  releaseSha: string | null
}

export type UpsertResult = Pick<IssueRow, 'id' | 'status' | 'event_count'> & {
  created: boolean
}

export async function upsertIssue(input: UpsertInput): Promise<UpsertResult> {
  const { rows } = await pool.query<UpsertResult>(
    `
    INSERT INTO issues (
      app_slug,
      environment,
      fingerprint,
      title,
      level,
      last_source,
      last_message,
      last_stack,
      last_component,
      last_url,
      last_release
    )
    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      $7,
      $8,
      $9,
      $10,
      $11
    )
    ON CONFLICT (app_slug, environment, fingerprint) DO UPDATE
    SET
      event_count = issues.event_count + 1,
      last_seen = now(),
      level = EXCLUDED.level,
      last_source = EXCLUDED.last_source,
      last_message = EXCLUDED.last_message,
      last_stack = EXCLUDED.last_stack,
      last_component = EXCLUDED.last_component,
      last_url = EXCLUDED.last_url,
      last_release = EXCLUDED.last_release,
      alert_step = CASE
        WHEN issues.status = 'resolved' OR issues.last_seen < now() - interval '24 hours' THEN 0
        ELSE issues.alert_step
      END,
      alert_cooldown_until = CASE
        WHEN issues.status = 'resolved' THEN NULL
        ELSE issues.alert_cooldown_until
      END,
      status = CASE
        WHEN issues.status = 'resolved' THEN 'unresolved'
        ELSE issues.status
      END
    RETURNING
      id,
      status,
      event_count,
      (xmax = 0) AS created
    `,
    [
      input.appSlug,
      input.environment,
      input.fingerprint,
      input.title,
      input.level,
      input.source,
      input.message,
      input.stack,
      input.component,
      input.url,
      input.releaseSha
    ]
  )
  return rows[0]
}
