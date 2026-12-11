import { z } from 'zod'
import { FIELD_LIMITS, MAX_CONTEXT_JSON_CHARS } from '@/constants/limits'
import { getAllowedApps } from '@/lib/env'
import type { IngestPayload } from '@/types/ingest'
import { EVENT_SOURCES, ISSUE_ENVIRONMENTS, ISSUE_LEVELS } from '@/types/issue'

const SLUG_RE = /^[a-z0-9-]{1,32}$/
const TRUNCATED_FIELDS = [
  'message',
  'name',
  'stack',
  'url',
  'component',
  'releaseSha'
] as const

function fitsContext(context: unknown): boolean {
  try {
    return JSON.stringify(context).length <= MAX_CONTEXT_JSON_CHARS
  } catch {
    return false
  }
}

function prepare(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return raw
  const body = { ...(raw as Record<string, unknown>) }
  for (const field of TRUNCATED_FIELDS) {
    const value = body[field]
    if (typeof value === 'string')
      body[field] = value.slice(0, FIELD_LIMITS[field])
  }
  if (body.context !== undefined && !fitsContext(body.context))
    delete body.context
  return body
}

function buildSchema(allowed: string[]) {
  return z.object({
    appSlug: z
      .string()
      .regex(SLUG_RE)
      .refine((slug) => allowed.includes(slug)),
    message: z.string().min(1).max(FIELD_LIMITS.message),
    environment: z.enum(ISSUE_ENVIRONMENTS).default('production'),
    level: z.enum(ISSUE_LEVELS).default('error'),
    source: z.enum(EVENT_SOURCES).default('app'),
    name: z.string().max(FIELD_LIMITS.name).optional(),
    stack: z.string().max(FIELD_LIMITS.stack).optional(),
    url: z.string().max(FIELD_LIMITS.url).optional(),
    component: z.string().max(FIELD_LIMITS.component).optional(),
    releaseSha: z.string().max(FIELD_LIMITS.releaseSha).optional(),
    context: z.record(z.string(), z.unknown()).optional()
  })
}

type IngestSchema = ReturnType<typeof buildSchema>

// One entry, rebuilt only when ALLOWED_APPS changes
let cached: { key: string; schema: IngestSchema } | null = null

function getSchema(): IngestSchema {
  const allowed = getAllowedApps()
  const key = allowed.join(',')
  if (!cached || cached.key !== key)
    cached = { key, schema: buildSchema(allowed) }
  return cached.schema
}

export function parseIngestPayload(raw: unknown): IngestPayload | null {
  const result = getSchema().safeParse(prepare(raw))
  return result.success ? result.data : null
}
