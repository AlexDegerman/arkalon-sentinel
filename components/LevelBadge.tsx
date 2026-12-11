import type { IssueLevel } from '@/types/issue'

const DOT: Record<IssueLevel, string> = {
  fatal: 'bg-status-fail',
  error: 'bg-status-fail',
  warning: 'bg-status-warning'
}

export function LevelBadge({ level }: { level: IssueLevel }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs">
      <span aria-hidden="true" className={`size-2 ${DOT[level]}`} />
      {level}
    </span>
  )
}
