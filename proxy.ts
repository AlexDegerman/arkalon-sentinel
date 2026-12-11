import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_COOKIE, isValidCookieValue } from '@/lib/adminAuth'

export function proxy(request: NextRequest) {
  if (isValidCookieValue(request.cookies.get(ADMIN_COOKIE)?.value))
    return NextResponse.next()
  // Relative Location so the redirect never carries the container host
  return new NextResponse(null, {
    status: 307,
    headers: { location: '/login' }
  })
}

export const config = {
  matcher: ['/((?!login|api/health|api/internal|_next|favicon\\.ico).*)']
}
