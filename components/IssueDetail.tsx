import { setIssueStatus } from '@/app/actions/issueStatus'
import { LevelBadge } from '@/components/LevelBadge'
import { StatusPill } from '@/components/StatusPill'
import type { IssueDetail } from '@/lib/issueQueries'
import type { IssueStatus } from '@/types/issue'
import { CopyIssueButton } from './CopyIssueButton'
import { buildIssueReport } from '@/lib/issueReport'

const PANEL = 'rounded border border-border-default bg-surface-panel p-4'
const LABEL = 'text-xs font-semibold uppercase text-text-muted'
const VALUE = 'font-mono text-code wrap-break-word'

function formatUtc(iso: string): string {
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`
}

function alertState(issue: IssueDetail): string {
  if (issue.status === 'ignored') return 'muted while ignored'
  if (issue.status === 'resolved')
    return 'next occurrence reopens and alerts as new'
  if (issue.alertCooldownUntil === null) return 'next occurrence alerts'
  if (Date.parse(issue.alertCooldownUntil) <= Date.now()) {
    return `step ${issue.alertStep}, next occurrence alerts`
  }
  return `step ${issue.alertStep}, next alert allowed after ${formatUtc(issue.alertCooldownUntil)}`
}

function StatusForm({
  id,
  status,
  label
}: {
  id: string
  status: IssueStatus
  label: string
}) {
  return (
    <form action={setIssueStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        className="min-h-10 rounded border border-border-default px-4 font-semibold hover:border-accent-sentinel"
      >
        {label}
      </button>
    </form>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className={LABEL}>{label}</dt>
      <dd className={VALUE}>{value}</dd>
    </div>
  )
}

export function IssueDetailView({ issue }: { issue: IssueDetail }) {
  const alerts = alertState(issue)

  return (
    <div className="flex flex-col gap-4">
      <section className={PANEL}>
        <h1 className="font-mono text-lg font-semibold wrap-break-word">
          {issue.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusPill status={issue.status} />
          <LevelBadge level={issue.level} />
          <span>
            {issue.appSlug} ({issue.environment})
          </span>
          <span className="text-text-muted">source: {issue.source}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {issue.status === 'unresolved' ? (
            <>
              <StatusForm id={issue.id} status="resolved" label="Resolve" />
              <StatusForm id={issue.id} status="ignored" label="Ignore" />
            </>
          ) : (
            <StatusForm id={issue.id} status="unresolved" label="Reopen" />
          )}
          <CopyIssueButton report={buildIssueReport(issue)} />
        </div>
      </section>

      <section className={PANEL}>
        <dl className="grid gap-3 sm:grid-cols-3">
          <Field label="Occurrences" value={issue.eventCount} />
          <Field label="First seen" value={formatUtc(issue.firstSeen)} />
          <Field label="Last seen" value={formatUtc(issue.lastSeen)} />
          <div className="sm:col-span-3">
            <dt className={LABEL}>Alerts</dt>
            <dd className={VALUE}>{alerts}</dd>
          </div>
        </dl>
      </section>

      <section className={PANEL}>
        <h2 className={LABEL}>Latest message</h2>
        <p className="mt-2 whitespace-pre-wrap font-mono text-code wrap-break-word">
          {issue.message}
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {issue.component ? (
            <Field label="Component" value={issue.component} />
          ) : null}
          {issue.url ? <Field label="URL" value={issue.url} /> : null}
          {issue.release ? (
            <Field label="Release" value={issue.release} />
          ) : null}
        </dl>
      </section>

      {issue.stack ? (
        <section className={PANEL}>
          <h2 className={LABEL}>Stack</h2>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap font-mono text-code wrap-break-word">
            {issue.stack}
          </pre>
        </section>
      ) : null}
    </div>
  )
}
