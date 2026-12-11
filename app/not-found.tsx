import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <h1 className="text-lg font-semibold">Not found</h1>
      <p className="text-text-muted">This page does not exist.</p>
      <Link href="/" className="text-accent-sentinel underline">
        All issues
      </Link>
    </main>
  )
}
