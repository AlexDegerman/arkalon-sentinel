import Link from 'next/link'
import { LevelBadge } from '@/components/LevelBadge'
import { listHref } from '@/lib/issueQueries'
import type { IssueListItem, ListParams } from '@/lib/issueQueries'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

function formatLastSeen(iso: string): string {
  const date = new Date(iso)
  const sameDay = iso.slice(0, 10) === new Date().toISOString().slice(0, 10)
  if (sameDay) return `${iso.slice(11, 16)} UTC`
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}

type Props = {
  items: IssueListItem[]
  hasNext: boolean
  hasAny: boolean
  params: ListParams
}

export function IssueList({ items, hasNext, hasAny, params }: Props) {
  if (items.length === 0 && params.page === 1) {
    return (
      <p className="rounded border border-border-subtle bg-surface-panel p-6 text-center text-text-muted">
        {hasAny ? 'No issues here' : 'No issues yet. Sentinel is listening.'}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {items.length === 0 ? (
        <p className="rounded border border-border-subtle bg-surface-panel p-6 text-center text-text-muted">
          No issues here
        </p>
      ) : (
        <>
          <table className="hidden w-full table-fixed text-left sm:table">
            <thead>
              <tr className="border-b border-border-default text-xs uppercase text-text-muted">
                <th scope="col" className="w-24 px-3 py-2 font-semibold">
                  Lvl
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Title
                </th>
                <th scope="col" className="w-24 px-3 py-2 font-semibold">
                  App
                </th>
                <th scope="col" className="w-24 px-3 py-2 font-semibold">
                  Count
                </th>
                <th scope="col" className="w-28 px-3 py-2 font-semibold">
                  Last seen
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-border-subtle bg-surface-card"
                >
                  <td className="px-3 py-2">
                    <LevelBadge level={item.level} />
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/issues/${item.id}`}
                      className="block truncate font-mono text-[13px] hover:text-accent-sentinel"
                    >
                      {item.title}
                    </Link>
                  </td>
                  <td className="truncate px-3 py-2">{item.appSlug}</td>
                  <td className="px-3 py-2 font-mono text-[13px]">
                    {item.eventCount}
                  </td>
                  <td className="px-3 py-2 font-mono text-[13px]">
                    {formatLastSeen(item.lastSeen)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="flex flex-col gap-2 sm:hidden">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded border border-border-default bg-surface-card"
              >
                <Link href={`/issues/${item.id}`} className="block p-3">
                  <div className="flex items-center justify-between gap-2">
                    <LevelBadge level={item.level} />
                    <span className="font-mono text-xs text-text-muted">
                      {formatLastSeen(item.lastSeen)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 wrap-break-word font-mono text-[13px]">
                    {item.title}
                  </p>
                  <p className="mt-2 flex gap-4 text-xs text-text-muted">
                    <span>{item.appSlug}</span>
                    <span className="font-mono">{item.eventCount} events</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {params.page > 1 || hasNext ? (
        <nav aria-label="Pagination" className="flex justify-end gap-2">
          {params.page > 1 ? (
            <Link
              href={listHref({ ...params, page: params.page - 1 })}
              className="inline-flex min-h-10 items-center rounded border border-border-default px-4 text-text-muted hover:text-text-primary"
            >
              Newer
            </Link>
          ) : null}
          {hasNext ? (
            <Link
              href={listHref({ ...params, page: params.page + 1 })}
              className="inline-flex min-h-10 items-center rounded border border-border-default px-4 text-text-muted hover:text-text-primary"
            >
              Older
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  )
}
