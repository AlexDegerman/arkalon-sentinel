import 'server-only'
import {
  ALERT_COLOR_ERROR,
  ALERT_COLOR_WARNING,
  ALERT_MAX_STEP,
  COOLDOWN_LADDER_HOURS,
  DISCORD_DESCRIPTION_MAX,
  DISCORD_FIELD_VALUE_MAX
} from '@/constants/alerts'
import { pool } from '@/lib/db'
import { sendDiscord } from '@/lib/discord'
import type { DiscordAlert, DiscordField } from '@/lib/discord'
import { getPublicUrl } from '@/lib/env'
import type { IssueRow } from '@/types/issue'

export type ClaimedAlert = IssueRow & {
  prev_count: string
  prev_alert: Date | null
}

const FENCE = '```'

export async function claimAlert(
  issueId: string
): Promise<ClaimedAlert | null> {
  const { rows } = await pool.query<ClaimedAlert>(
    `
    UPDATE issues
    SET
      last_alert_at = now(),
      alert_cooldown_until = now() + make_interval(hours => ($2::int[])[LEAST(issues.alert_step, $3::int) + 1]),
      alert_step = LEAST(issues.alert_step + 1, $3::int),
      count_at_last_alert = issues.event_count
    FROM (
      SELECT
        id,
        count_at_last_alert AS prev_count,
        last_alert_at AS prev_alert
      FROM issues
      WHERE id = $1
      FOR UPDATE
    ) p
    WHERE issues.id = p.id
      AND issues.status = 'unresolved'
      AND (issues.alert_cooldown_until IS NULL OR issues.alert_cooldown_until <= now())
    RETURNING
      issues.*,
      p.prev_count,
      p.prev_alert
    `,
    [issueId, COOLDOWN_LADDER_HOURS, ALERT_MAX_STEP]
  )
  return rows[0] ?? null
}

function field(name: string, value: string): DiscordField {
  return { name, value: value.slice(0, DISCORD_FIELD_VALUE_MAX), inline: true }
}

function buildDescription(issue: ClaimedAlert): string {
  if (!issue.last_stack)
    return issue.last_message.slice(0, DISCORD_DESCRIPTION_MAX)
  const room = DISCORD_DESCRIPTION_MAX - 2 * (FENCE.length + 1)
  const stack = issue.last_stack.replaceAll(FENCE, "'''").slice(0, room)
  return `${FENCE}\n${stack}\n${FENCE}`
}

function buildAlertMessage(issue: ClaimedAlert): DiscordAlert {
  const isNew = issue.alert_step === 1
  const since = (
    BigInt(issue.event_count) - BigInt(issue.prev_count)
  ).toString()
  const prefix = isNew
    ? `[${issue.app_slug}] NEW: `
    : `[${issue.app_slug}] RECURRING (+${since}): `

  const fields: DiscordField[] = [
    field('App', `${issue.app_slug} (${issue.environment})`),
    field('Level', issue.level),
    field('Source', issue.last_source),
    field(
      'Occurrences',
      isNew
        ? issue.event_count
        : `${issue.event_count} (+${since} since last alert)`
    ),
    field('First seen', issue.first_seen.toISOString()),
    field('Last seen', issue.last_seen.toISOString())
  ]
  if (issue.last_component)
    fields.push(field('Component', issue.last_component))
  if (issue.last_url) fields.push(field('URL', issue.last_url))
  if (issue.last_release) fields.push(field('Release', issue.last_release))

  return {
    title: `${prefix}${issue.title}`,
    url: `${getPublicUrl().replace(/\/+$/, '')}/issues/${issue.id}`,
    description: buildDescription(issue),
    color: issue.level === 'warning' ? ALERT_COLOR_WARNING : ALERT_COLOR_ERROR,
    fields
  }
}

export async function dispatchAlert(issue: ClaimedAlert): Promise<void> {
  try {
    await sendDiscord(buildAlertMessage(issue))
  } catch (err) {
    console.error('alert dispatch failed', err)
  }
}
