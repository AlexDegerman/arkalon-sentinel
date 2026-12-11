import 'server-only'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

export function getInternalSecret(): string {
  return required('INTERNAL_SERVICE_SECRET')
}

export function getAdminKey(): string {
  return required('SENTINEL_ADMIN_KEY')
}

export function getDiscordWebhookUrl(): string {
  return required('DISCORD_WEBHOOK_URL')
}

export function getPublicUrl(): string {
  return required('SENTINEL_PUBLIC_URL')
}

export function getAllowedApps(): string[] {
  return required('ALLOWED_APPS')
    .split(',')
    .map((slug) => slug.trim())
    .filter(Boolean)
}
