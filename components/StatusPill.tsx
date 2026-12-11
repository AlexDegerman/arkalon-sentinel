import type { IssueStatus } from '@/types/issue'

const STYLES: Record<IssueStatus, { label: string; className: string }> = {
  unresolved: {
    label: 'Unresolved',
    className: 'border-status-ready bg-status-ready text-text-inverted'
  },
  resolved: {
    label: 'Resolved',
    className: 'border-status-success text-status-success'
  },
  ignored: {
    label: 'Ignored',
    className: 'border-text-muted text-text-muted'
  }
}

export function StatusPill({ status }: { status: IssueStatus }) {
  const style = STYLES[status]
  return (
    <span
      className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${style.className}`}
    >
      {style.label}
    </span>
  )
}
