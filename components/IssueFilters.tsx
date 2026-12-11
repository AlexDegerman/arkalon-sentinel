import Link from 'next/link'
import { listHref } from '@/lib/issueQueries'
import type { ListParams, ListStatus, StatusCounts } from '@/lib/issueQueries'

const TABS: { status: ListStatus; label: string }[] = [
  { status: 'unresolved', label: 'Unresolved' },
  { status: 'resolved', label: 'Resolved' },
  { status: 'ignored', label: 'Ignored' },
  { status: 'all', label: 'All' }
]

const BASE = 'inline-flex min-h-10 items-center rounded border px-3'
const ACTIVE = 'border-accent-sentinel text-text-primary'
const IDLE = 'border-border-default text-text-muted hover:text-text-primary'

type Props = {
  counts: StatusCounts
  apps: string[]
  params: ListParams
}

export function IssueFilters({ counts, apps, params }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Status filter" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = params.status === tab.status
          return (
            <Link
              key={tab.status}
              href={listHref({ ...params, status: tab.status, page: 1 })}
              aria-current={active ? 'page' : undefined}
              className={`${BASE} ${active ? ACTIVE : IDLE}`}
            >
              {tab.label}{' '}
              <span className="ml-2 font-mono">{counts[tab.status]}</span>
            </Link>
          )
        })}
      </nav>
      <nav
        aria-label="App filter"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="text-xs font-semibold uppercase text-text-muted">
          App
        </span>
        <Link
          href={listHref({ ...params, app: undefined, page: 1 })}
          aria-current={params.app === undefined ? 'page' : undefined}
          className={`${BASE} ${params.app === undefined ? ACTIVE : IDLE}`}
        >
          All
        </Link>
        {apps.map((app) => (
          <Link
            key={app}
            href={listHref({ ...params, app, page: 1 })}
            aria-current={params.app === app ? 'page' : undefined}
            className={`${BASE} ${params.app === app ? ACTIVE : IDLE}`}
          >
            {app}
          </Link>
        ))}
      </nav>
    </div>
  )
}
