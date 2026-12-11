import 'server-only'
import { createHmac } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAdminKey } from '@/lib/env'
import { safeEqual } from '@/lib/secret'

export const ADMIN_COOKIE = 'sentinel_admin'

const COOKIE_CONTEXT = 'sentinel-admin-v1'

export function expectedCookieValue(): string {
  return createHmac('sha256', getAdminKey())
    .update(COOKIE_CONTEXT)
    .digest('hex')
}

export function isValidCookieValue(value: string | undefined): boolean {
  return value !== undefined && safeEqual(value, expectedCookieValue())
}

export async function requireAdmin(): Promise<void> {
  const store = await cookies()
  if (!isValidCookieValue(store.get(ADMIN_COOKIE)?.value)) redirect('/login')
}
