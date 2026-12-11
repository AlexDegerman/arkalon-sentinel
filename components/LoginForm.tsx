import { login } from '@/app/actions/auth'

export const LOGIN_ERRORS = ['invalid', 'rate'] as const

export type LoginError = (typeof LOGIN_ERRORS)[number]

const MESSAGES: Record<LoginError, string> = {
  invalid: 'Invalid key',
  rate: 'Too many attempts, wait a minute'
}

export function LoginForm({
  error,
  next
}: {
  error: LoginError | null
  next: string
}) {
  return (
    <form
      action={login}
      className="flex flex-col gap-4 rounded-lg border border-border-default bg-surface-panel p-6"
    >
      <input type="hidden" name="next" value={next} />
      <div className="text-center">
        <h1 className="text-xl font-bold text-accent-sentinel">
          ARKALON SENTINEL
        </h1>
        <p className="mt-1 text-text-muted">Private error tracking</p>
      </div>
      <label
        htmlFor="key"
        className="text-xs font-semibold uppercase text-text-muted"
      >
        Admin key
      </label>
      <input
        id="key"
        name="key"
        type="password"
        required
        autoComplete="current-password"
        className="min-h-10 rounded border border-border-default bg-surface-card px-3 font-mono text-text-primary"
      />
      <button
        type="submit"
        className="min-h-10 rounded bg-accent-sentinel px-4 font-semibold text-text-inverted"
      >
        Sign in
      </button>
      {error ? (
        <p role="alert" className="text-status-fail">
          {MESSAGES[error]}
        </p>
      ) : null}
    </form>
  )
}
