import 'server-only'
import {
  DISCORD_DESCRIPTION_MAX,
  DISCORD_MAX_FIELDS,
  DISCORD_TIMEOUT_MS,
  DISCORD_TITLE_MAX
} from '@/constants/alerts'
import { getDiscordWebhookUrl } from '@/lib/env'

export type DiscordField = { name: string; value: string; inline?: boolean }

export type DiscordAlert = {
  title: string
  url: string
  description: string
  color: number
  fields: DiscordField[]
}

export async function sendDiscord(payload: DiscordAlert): Promise<void> {
  try {
    const res = await fetch(getDiscordWebhookUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [
          {
            title: payload.title.slice(0, DISCORD_TITLE_MAX),
            url: payload.url,
            description: payload.description.slice(0, DISCORD_DESCRIPTION_MAX),
            color: payload.color,
            fields: payload.fields.slice(0, DISCORD_MAX_FIELDS),
            timestamp: new Date().toISOString()
          }
        ]
      }),
      signal: AbortSignal.timeout(DISCORD_TIMEOUT_MS)
    })
    if (!res.ok)
      console.error('discord webhook failed', res.status, await res.text())
  } catch (err) {
    console.error('discord webhook error', err)
  }
}
