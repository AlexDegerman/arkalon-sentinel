import { z } from 'zod'
import { LOGIN_ERRORS, LoginForm } from '@/components/LoginForm'
import { safeNextPath } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'

const errorSchema = z.enum(LOGIN_ERRORS)

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const { error, next } = await searchParams
  const parsed = errorSchema.safeParse(error)

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-12">
      <LoginForm
        error={parsed.success ? parsed.data : null}
        next={safeNextPath(next)}
      />
    </main>
  )
}
