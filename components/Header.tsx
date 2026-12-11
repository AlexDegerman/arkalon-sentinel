import Link from 'next/link'
import { logout } from '@/app/actions/auth'

export function Header({ showBack = false }: { showBack?: boolean }) {
  return (
    <header className="border-b border-border-subtle bg-bg-elevated">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {showBack ? (
          <Link href="/" className="text-text-muted hover:text-text-primary">
            &lt; All issues
          </Link>
        ) : (
          <Link
            href="/"
            className="text-base font-bold text-accent-sentinel sm:text-xl"
          >
            ARKALON SENTINEL
          </Link>
        )}
        <form action={logout}>
          <button
            type="submit"
            className="min-h-10 rounded border border-border-default px-3 text-text-muted hover:text-text-primary"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  )
}
