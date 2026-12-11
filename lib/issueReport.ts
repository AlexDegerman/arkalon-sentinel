import { APP_CONTEXTS, FALLBACK_APP_CONTEXT } from '@/constants/apps'
import type { IssueDetail } from '@/lib/issueQueries'
import { scrubText } from '@/lib/scrub'
import type { EventSource } from '@/types/issue'

const QUESTIONS: Record<
  EventSource,
  (appName: string, hasStack: boolean) => string
> = {
  app: (appName, hasStack) =>
    `This error was thrown in the ${appName} code. Explain the likely root cause from the ${hasStack ? 'message and stack' : 'message'}, point to where in the code I should look, and suggest a fix.`,
  logwatch: (appName) =>
    `This was detected by a host log watcher reading Docker output and events for ${appName}, not thrown directly by app code. Explain what likely caused it, whether it is a real problem or harmless noise, and how to fix or prevent it.`,
  ops: (appName) =>
    `A ${appName} script or cron job reported this failure. Explain the likely causes and what to check on the server to find and fix it.`
}

export function buildIssueReport(issue: IssueDetail): string {
  const app = APP_CONTEXTS[issue.appSlug] ?? FALLBACK_APP_CONTEXT
  const lines = [
    'Error report from Arkalon Sentinel',
    '',
    `Title: ${issue.title}`,
    `App: ${issue.appSlug} (${issue.environment})`,
    `Level: ${issue.level}`,
    `Source: ${issue.source}`,
    `Occurrences: ${issue.eventCount}`,
    `First seen: ${issue.firstSeen}`,
    `Last seen: ${issue.lastSeen}`
  ]
  if (issue.component) lines.push(`Component: ${issue.component}`)
  if (issue.url) lines.push(`URL: ${issue.url}`)
  if (issue.release) lines.push(`Release: ${issue.release}`)
  lines.push('', 'App context:', `${app.name}: ${app.context}`)
  lines.push('', 'Latest message:', issue.message)
  if (issue.stack) lines.push('', 'Stack:', issue.stack)
  lines.push(
    '',
    'Question:',
    QUESTIONS[issue.source](app.name, issue.stack !== null)
  )
  // Second pass, so rows stored before a newer scrub pattern are covered too
  return scrubText(lines.join('\n'))
}
