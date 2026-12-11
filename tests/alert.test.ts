import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ALERT_MAX_STEP, COOLDOWN_LADDER_HOURS } from '@/constants/alerts'
import { claimAlert, dispatchAlert } from '@/lib/alert'
import { makeClaimedAlert } from '@/tests/fixtures'

const { query, sendDiscord } = vi.hoisted(() => ({
  query: vi.fn(),
  sendDiscord: vi.fn()
}))

vi.mock('@/lib/db', () => ({ pool: { query } }))
vi.mock('@/lib/discord', () => ({ sendDiscord }))

describe('alert', () => {
  beforeEach(() => {
    vi.stubEnv('SENTINEL_PUBLIC_URL', 'https://sentinel.test/')
    query.mockReset()
    sendDiscord.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('claimAlert passes ladder parameters and returns the claimed row', async () => {
    const row = makeClaimedAlert()
    query.mockResolvedValue({ rows: [row] })

    const res = await claimAlert('issue-1')
    expect(query.mock.calls[0][1]).toEqual([
      'issue-1',
      COOLDOWN_LADDER_HOURS,
      ALERT_MAX_STEP
    ])
    expect(res).toEqual(row)
  })

  it('claimAlert returns null when no row is returned', async () => {
    query.mockResolvedValue({ rows: [] })
    expect(await claimAlert('issue-1')).toBeNull()
  })

  it('formats a step 1 claim as NEW with exact event_count', async () => {
    await dispatchAlert(
      makeClaimedAlert({ alert_step: 1, event_count: '3', prev_count: '0' })
    )
    const payload = sendDiscord.mock.calls[0][0]
    expect(payload.title).toBe(
      '[rps] NEW: TypeError: Cannot read properties of undefined'
    )
    const occ = payload.fields.find(
      (f: { name: string }) => f.name === 'Occurrences'
    )
    expect(occ?.value).toBe('3')
  })

  it('formats a recurring claim with occurrence delta', async () => {
    await dispatchAlert(
      makeClaimedAlert({ alert_step: 2, event_count: '150', prev_count: '100' })
    )
    const payload = sendDiscord.mock.calls[0][0]
    expect(payload.title).toBe(
      '[rps] RECURRING (+50): TypeError: Cannot read properties of undefined'
    )
    const occ = payload.fields.find(
      (f: { name: string }) => f.name === 'Occurrences'
    )
    expect(occ?.value).toBe('150 (+50 since last alert)')
  })

  it('computes recurring difference accurately past Number.MAX_SAFE_INTEGER', async () => {
    await dispatchAlert(
      makeClaimedAlert({
        alert_step: 3,
        event_count: '9007199254740995',
        prev_count: '9007199254740992'
      })
    )
    const payload = sendDiscord.mock.calls[0][0]
    expect(payload.title.startsWith('[rps] RECURRING (+3): ')).toBe(true)
  })

  it('strips trailing slashes from SENTINEL_PUBLIC_URL in the embed URL', async () => {
    await dispatchAlert(
      makeClaimedAlert({ id: '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04' })
    )
    expect(sendDiscord.mock.calls[0][0].url).toBe(
      'https://sentinel.test/issues/8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04'
    )
  })

  it('sets embed color by level', async () => {
    await dispatchAlert(makeClaimedAlert({ level: 'error' }))
    expect(sendDiscord.mock.calls[0][0].color).toBe(0xff3b5c)

    await dispatchAlert(makeClaimedAlert({ level: 'fatal' }))
    expect(sendDiscord.mock.calls[1][0].color).toBe(0xff3b5c)

    await dispatchAlert(makeClaimedAlert({ level: 'warning' }))
    expect(sendDiscord.mock.calls[2][0].color).toBe(0xf0ad4e)
  })

  it('wraps stack in code fence, replaces triple backticks and limits to 2000 chars', async () => {
    const stack = `Error: \`\`\`bad\`\`\`\n${'x'.repeat(2500)}`
    await dispatchAlert(makeClaimedAlert({ last_stack: stack }))
    const desc: string = sendDiscord.mock.calls[0][0].description
    expect(desc.startsWith('```\n')).toBe(true)
    expect(desc.endsWith('\n```')).toBe(true)
    expect(desc).toContain("'''bad'''")
    expect(desc.length).toBeLessThanOrEqual(2000)
  })

  it('uses message cut to 2000 chars when stack is null', async () => {
    await dispatchAlert(
      makeClaimedAlert({ last_stack: null, last_message: 'm'.repeat(2500) })
    )
    const desc: string = sendDiscord.mock.calls[0][0].description
    expect(desc.length).toBe(2000)
  })

  it('includes optional Component, URL and Release fields only when present', async () => {
    await dispatchAlert(makeClaimedAlert())
    expect(sendDiscord.mock.calls[0][0].fields).toHaveLength(6)

    await dispatchAlert(
      makeClaimedAlert({
        last_component: 'worker',
        last_url: 'https://rps.test',
        last_release: 'sha123'
      })
    )
    expect(sendDiscord.mock.calls[1][0].fields).toHaveLength(9)
  })

  it('cuts field values to 1024 characters', async () => {
    await dispatchAlert(makeClaimedAlert({ last_component: 'c'.repeat(1500) }))
    const comp = sendDiscord.mock.calls[0][0].fields.find(
      (f: { name: string }) => f.name === 'Component'
    )
    expect(comp?.value.length).toBe(1024)
  })

  it('never throws when sendDiscord rejects and logs the error', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    sendDiscord.mockRejectedValue(new Error('network down'))

    await expect(dispatchAlert(makeClaimedAlert())).resolves.toBeUndefined()
    expect(errSpy).toHaveBeenCalled()
  })
})