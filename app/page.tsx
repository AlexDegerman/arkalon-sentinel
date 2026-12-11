import { Header } from "@/components/Header"
import { IssueFilters } from "@/components/IssueFilters"
import { IssueList } from "@/components/IssueList"
import { getAllowedApps } from "@/lib/env"
import { parseListParams, getStatusCounts, listIssues } from "@/lib/issueQueries"

export const dynamic = 'force-dynamic'

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = parseListParams(await searchParams)
  const [counts, { items, hasNext }] = await Promise.all([
    getStatusCounts(),
    listIssues(params)
  ])

  return (
    <>
      <Header />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
        <h1 className="sr-only">Issues</h1>
        <IssueFilters counts={counts} apps={getAllowedApps()} params={params} />
        <IssueList
          items={items}
          hasNext={hasNext}
          hasAny={counts.all > 0}
          params={params}
        />
      </main>
    </>
  )
}
