import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_COOKIE, isValidCookieValue } from '@/lib/adminAuth'

export function proxy(request: NextRequest) {
  if (isValidCookieValue(request.cookies.get(ADMIN_COOKIE)?.value))
    return NextResponse.next()
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`
  const url = new URL('/login', request.url)
  if (target !== '/') url.searchParams.set('next', target)
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!login|api/health|api/internal|_next|favicon\\.ico).*)']
}
