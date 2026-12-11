'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { ADMIN_COOKIE_MAX_AGE_SECONDS } from '@/constants/limits'
import {
  ADMIN_COOKIE,
  expectedCookieValue,
  requireAdmin,
  safeNextPath
} from '@/lib/adminAuth'
import { getAdminKey } from '@/lib/env'
import { isLoginBlocked, recordLoginFailure } from '@/lib/rateLimit'
import { safeEqual } from '@/lib/secret'

const keySchema = z.string().min(1).max(256)

function loginPath(error: 'invalid' | 'rate', next: string): string {
  const query = new URLSearchParams({ error })
  if (next !== '/') query.set('next', next)
  return `/login?${query}`
}

export async function login(formData: FormData): Promise<void> {
  const next = safeNextPath(formData.get('next'))
  if (isLoginBlocked()) redirect(loginPath('rate', next))

  const parsed = keySchema.safeParse(formData.get('key'))
  if (!parsed.success || !safeEqual(parsed.data, getAdminKey())) {
    recordLoginFailure()
    redirect(loginPath('invalid', next))
  }

  const store = await cookies()
  store.set(ADMIN_COOKIE, expectedCookieValue(), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_COOKIE_MAX_AGE_SECONDS
  })
  redirect(next)
}

export async function logout(): Promise<void> {
  await requireAdmin()
  const store = await cookies()
  store.delete(ADMIN_COOKIE)
  redirect('/login')
}
