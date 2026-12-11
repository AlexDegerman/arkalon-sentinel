import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildTitle, fingerprint } from '@/lib/fingerprint'
import { makeClaimedAlert, makeIngestRequest } from '@/tests/fixtures'

const { upsertIssue, claimAlert, dispatchAlert } = vi.hoisted(() => ({
  upsertIssue: vi.fn(),
  claimAlert: vi.fn(),
  dispatchAlert: vi.fn()
}))

vi.mock('@/lib/issues', () => ({ upsertIssue }))
vi.mock('@/lib/alert', () => ({ claimAlert, dispatchAlert }))

async function loadPost() {
  delete (globalThis as unknown as { sentinelIngestLimiter?: unknown })
    .sentinelIngestLimiter
  vi.resetModules()
  const mod = await import('@/app/api/internal/ingest/route')
  return mod.POST
}

describe('POST /api/internal/ingest', () => {
  beforeEach(() => {
    vi.stubEnv('INTERNAL_SERVICE_SECRET', 'test-secret')
    vi.stubEnv('ALLOWED_APPS', 'network,daily,rps,labs,nexus,ops')
    upsertIssue.mockReset().mockResolvedValue({
      id: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04',
      status: 'unresolved',
      event_count: '1',
      created: true
    })
    claimAlert.mockReset().mockResolvedValue(null)
    dispatchAlert.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('returns 401 for missing or wrong secret without calling upsertIssue', async () => {
    const POST = await loadPost()
    const missing = new Request('http://localhost/api/internal/ingest', {
      method: 'POST',
      body: JSON.stringify({ appSlug: 'rps', message: 'boom' })
    })
    const res1 = await POST(missing)
    expect(res1.status).toBe(401)
    expect(await res1.json()).toEqual({ success: false, error: 'unauthorized' })

    const res2 = await POST(
      makeIngestRequest(
        { appSlug: 'rps', message: 'boom' },
        { 'x-internal-secret': 'wrong' }
      )
    )
    expect(res2.status).toBe(401)
    expect(upsertIssue).not.toHaveBeenCalled()
  })

  it('returns 400 when content-length header is over 32768', async () => {
    const POST = await loadPost()
    const res = await POST(
      makeIngestRequest(
        { appSlug: 'rps', message: 'boom' },
        { 'content-length': '32769' }
      )
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({
      success: false,
      error: 'invalid_payload'
    })
  })

  it('returns 400 when body exceeds 32768 bytes without a length header', async () => {
    const POST = await loadPost()
    const req = new Request('http://localhost/api/internal/ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': 'test-secret'
      },
      body: JSON.stringify({ appSlug: 'rps', message: 'a'.repeat(33000) })
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({
      success: false,
      error: 'invalid_payload'
    })
  })

  it('returns 400 for invalid JSON and schema failure', async () => {
    const POST = await loadPost()
    const badJson = await POST(makeIngestRequest('{bad'))
    expect(badJson.status).toBe(400)

    const badSchema = await POST(
      makeIngestRequest({ appSlug: 'unknown', message: 'boom' })
    )
    expect(badSchema.status).toBe(400)
  })

  it('returns 429 for the 121st request from one slug within a minute', async () => {
    const POST = await loadPost()
    for (let i = 0; i < 120; i++) {
      const res = await POST(
        makeIngestRequest({ appSlug: 'rps', message: 'boom' })
      )
      expect(res.status).toBe(200)
    }
    const blocked = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(blocked.status).toBe(429)
    expect(await blocked.json()).toEqual({
      success: false,
      error: 'rate_limited'
    })
  })

  it('stores scrubbed message, stack and url using context secrets', async () => {
    const POST = await loadPost()
    const res = await POST(
      makeIngestRequest({
        appSlug: 'rps',
        name: 'AuthError',
        message: 'failed from 203.0.113.9 with mysecret123',
        stack: '    at auth (/app/auth.ts:10:2)\n    mysecret123',
        url: 'https://rps.test/login?token=abc#frag',
        context: { apiToken: 'mysecret123' }
      })
    )
    expect(res.status).toBe(200)
    expect(upsertIssue).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'failed from [ip] with [redacted]',
        stack: '    at auth (/app/auth.ts:10:2)\n    [redacted]',
        url: 'https://rps.test/login'
      })
    )
  })

  it('computes title and fingerprint from scrubbed values', async () => {
    const POST = await loadPost()
    await POST(
      makeIngestRequest({
        appSlug: 'rps',
        environment: 'production',
        name: 'Error',
        message: 'bad from 203.0.113.9',
        stack: '    at run (/app/run.ts:4:2)'
      })
    )
    const scrubbedMsg = 'bad from [ip]'
    expect(upsertIssue).toHaveBeenCalledWith(
      expect.objectContaining({
        title: buildTitle('Error', scrubbedMsg),
        fingerprint: fingerprint({
          appSlug: 'rps',
          environment: 'production',
          name: 'Error',
          message: scrubbedMsg,
          stack: '    at run (/app/run.ts:4:2)'
        })
      })
    )
  })

  it('clips values that scrubbing lengthened back to column limits', async () => {
    const POST = await loadPost()
    const msg = '::1 '.repeat(500)
    expect(msg.length).toBe(2000)

    await POST(makeIngestRequest({ appSlug: 'rps', message: msg }))
    const call = upsertIssue.mock.calls[0][0]
    expect(call.message.length).toBe(2000)
  })

  it('passes empty optional fields as null', async () => {
    const POST = await loadPost()
    await POST(
      makeIngestRequest({
        appSlug: 'rps',
        message: 'boom',
        stack: '',
        component: '',
        url: '',
        releaseSha: ''
      })
    )
    expect(upsertIssue).toHaveBeenCalledWith(
      expect.objectContaining({
        stack: null,
        component: null,
        url: null,
        releaseSha: null
      })
    )
  })

  it('returns alertSent true and dispatches claimed alert when claim succeeds', async () => {
    const claimed = makeClaimedAlert()
    claimAlert.mockResolvedValue(claimed)
    const POST = await loadPost()

    const res = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      success: true,
      issueId: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04',
      createdIssue: true,
      alertSent: true
    })
    expect(dispatchAlert).toHaveBeenCalledWith(claimed)
  })

  it('returns alertSent false and never calls dispatchAlert when claim returns null', async () => {
    const POST = await loadPost()
    const res = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      success: true,
      issueId: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04',
      createdIssue: true,
      alertSent: false
    })
    expect(dispatchAlert).not.toHaveBeenCalled()
  })

  it('logs a claim failure and still responds 200 with alertSent false', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    claimAlert.mockRejectedValue(new Error('db busy'))
    const POST = await loadPost()

    const res = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      success: true,
      issueId: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04',
      createdIssue: true,
      alertSent: false
    })
    expect(errSpy).toHaveBeenCalled()
  })

  it('logs an upsert failure and returns 500 with internal_error', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    upsertIssue.mockRejectedValue(new Error('pg down'))
    const POST = await loadPost()

    const res = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({
      success: false,
      error: 'internal_error'
    })
    expect(errSpy).toHaveBeenCalled()
  })

  it('responds 200 without waiting for dispatchAlert to settle', async () => {
    claimAlert.mockResolvedValue(makeClaimedAlert())
    dispatchAlert.mockImplementation(() => new Promise(() => {}))
    const POST = await loadPost()

    const res = await POST(
      makeIngestRequest({ appSlug: 'rps', message: 'boom' })
    )
    expect(res.status).toBe(200)
  })
})
