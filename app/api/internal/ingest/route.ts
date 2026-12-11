import { FIELD_LIMITS, MAX_BODY_BYTES } from '@/constants/limits'
import { claimAlert, dispatchAlert } from '@/lib/alert'
import { buildTitle, fingerprint } from '@/lib/fingerprint'
import { parseIngestPayload } from '@/lib/ingestSchema'
import { upsertIssue } from '@/lib/issues'
import { allowIngest } from '@/lib/rateLimit'
import { contextSecrets, scrubText, scrubUrl } from '@/lib/scrub'
import { isValidInternalSecret } from '@/lib/secret'
import type { IngestErrorCode, IngestResponseBody } from '@/types/ingest'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function fail(error: IngestErrorCode, status: number): Response {
  const body: IngestResponseBody = { success: false, error }
  return Response.json(body, { status })
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

// Scrubbing can lengthen text, so clip again to the column sizes
function clip(value: string, max: number): string {
  return value.slice(0, max)
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!isValidInternalSecret(request.headers.get('x-internal-secret'))) {
      return fail('unauthorized', 401)
    }

    const declared = Number(request.headers.get('content-length') ?? 0)
    if (declared > MAX_BODY_BYTES) return fail('invalid_payload', 400)

    const text = await request.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES)
      return fail('invalid_payload', 400)

    const payload = parseIngestPayload(readJson(text))
    if (!payload) return fail('invalid_payload', 400)

    if (!allowIngest(payload.appSlug)) return fail('rate_limited', 429)

    const secrets = contextSecrets(payload.context)
    const message = clip(
      scrubText(payload.message, secrets),
      FIELD_LIMITS.message
    )
    const stack = payload.stack
      ? clip(scrubText(payload.stack, secrets), FIELD_LIMITS.stack)
      : ''
    const url = payload.url
      ? clip(scrubUrl(payload.url, secrets), FIELD_LIMITS.url)
      : ''
    const name = payload.name
      ? clip(scrubText(payload.name, secrets), FIELD_LIMITS.name)
      : ''
    const component = payload.component
      ? clip(scrubText(payload.component, secrets), FIELD_LIMITS.component)
      : ''

    const issue = await upsertIssue({
      appSlug: payload.appSlug,
      environment: payload.environment,
      fingerprint: fingerprint({
        appSlug: payload.appSlug,
        environment: payload.environment,
        name: name || undefined,
        message,
        stack
      }),
      title: buildTitle(name || undefined, message),
      level: payload.level,
      source: payload.source,
      message,
      stack: stack || null,
      component: component || null,
      url: url || null,
      releaseSha: payload.releaseSha || null
    })

    let alertSent = false
    try {
      const claimed = await claimAlert(issue.id)
      if (claimed) {
        alertSent = true
        void dispatchAlert(claimed)
      }
    } catch (err) {
      console.error('alert claim failed', err)
    }

    const body: IngestResponseBody = {
      success: true,
      issueId: issue.id,
      createdIssue: issue.created,
      alertSent
    }
    return Response.json(body)
  } catch (err) {
    console.error('ingest failed', err)
    return fail('internal_error', 500)
  }
}
