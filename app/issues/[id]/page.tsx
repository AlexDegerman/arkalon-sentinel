import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { IssueDetailView } from '@/components/IssueDetail'
import { getIssue } from '@/lib/issueQueries'

export const dynamic = 'force-dynamic'

export default async function IssuePage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const issue = await getIssue(id)
  if (!issue) notFound()

  return (
    <>
      <Header showBack />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <IssueDetailView issue={issue} />
      </main>
    </>
  )
}
