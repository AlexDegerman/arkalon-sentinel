import 'server-only'
import { createHash, timingSafeEqual } from 'node:crypto'
import { getInternalSecret } from '@/lib/env'

export function safeEqual(a: string, b: string): boolean {
  const digestA = createHash('sha256').update(a).digest()
  const digestB = createHash('sha256').update(b).digest()
  return timingSafeEqual(digestA, digestB)
}

export function isValidInternalSecret(provided: string | null): boolean {
  if (!provided) return false
  return safeEqual(provided, getInternalSecret())
}
