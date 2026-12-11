import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sendDiscord } from '@/lib/discord'

describe('discord', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.test/webhook')
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('POSTs one embed to the webhook URL with JSON content type and abort signal', async () => {
    await sendDiscord({
      title: 'Title',
      url: 'https://sentinel.test/issues/1',
      description: 'Desc',
      color: 0xff3b5c,
      fields: [{ name: 'App', value: 'rps', inline: true }]
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://discord.test/webhook')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('cuts title to 256, description to 2000 and fields to 10', async () => {
    const fields = Array.from({ length: 12 }, (_, i) => ({
      name: `F${i}`,
      value: 'v'
    }))
    await sendDiscord({
      title: 't'.repeat(300),
      url: 'https://sentinel.test/issues/1',
      description: 'd'.repeat(2500),
      color: 0xff3b5c,
      fields
    })

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    const embed = body.embeds[0]
    expect(embed.title.length).toBe(256)
    expect(embed.description.length).toBe(2000)
    expect(embed.fields).toHaveLength(10)
  })

  it('includes an ISO timestamp', async () => {
    await sendDiscord({
      title: 'Title',
      url: 'https://sentinel.test/issues/1',
      description: 'Desc',
      color: 0xff3b5c,
      fields: []
    })

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.embeds[0].timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
    )
  })

  it('logs status and body on non-OK response without throwing', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockResolvedValue(new Response('bad request', { status: 400 }))

    await expect(
      sendDiscord({
        title: 'Title',
        url: 'https://sentinel.test/issues/1',
        description: 'Desc',
        color: 0xff3b5c,
        fields: []
      })
    ).resolves.toBeUndefined()

    expect(errSpy).toHaveBeenCalledWith(
      'discord webhook failed',
      400,
      'bad request'
    )
  })

  it('logs and does not throw when fetch rejects', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockRejectedValue(new Error('timeout'))

    await expect(
      sendDiscord({
        title: 'Title',
        url: 'https://sentinel.test/issues/1',
        description: 'Desc',
        color: 0xff3b5c,
        fields: []
      })
    ).resolves.toBeUndefined()

    expect(errSpy).toHaveBeenCalled()
  })

  it('logs and does not throw when DISCORD_WEBHOOK_URL is unset', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('DISCORD_WEBHOOK_URL', '')

    await expect(
      sendDiscord({
        title: 'Title',
        url: 'https://sentinel.test/issues/1',
        description: 'Desc',
        color: 0xff3b5c,
        fields: []
      })
    ).resolves.toBeUndefined()

    expect(errSpy).toHaveBeenCalled()
  })
})
