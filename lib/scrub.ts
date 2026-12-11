import { isIPv6 } from 'node:net'

const HEADER_KEYS = ['authorization', 'set-cookie', 'cookie']
const VALUE_KEYS = [
  'x-internal-secret',
  'x-admin-key',
  'password',
  'secret',
  'token',
  'session'
]
const SENSITIVE_KEYS = [...HEADER_KEYS, ...VALUE_KEYS]
const MIN_SECRET_LENGTH = 6

const CONNECTION_STRING_RE = /\bpostgres(?:ql)?:\/\/[^\s'"`<>]+/gi
const HEADER_RE = new RegExp(
  `(?<![A-Za-z0-9])(${HEADER_KEYS.join('|')})(["']?\\s*[:=]\\s*)[^\\r\\n]*`,
  'gi'
)
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi
const VALUE_RE = new RegExp(
  `(?<![A-Za-z0-9])(${VALUE_KEYS.join('|')})(["']?\\s*[:=]\\s*)("[^"]*"|'[^']*'|[^\\s,;&]+)`,
  'gi'
)
const RECOVERY_CODE_RE = /\b[A-Z]{3,12}-[A-Z]{3,12}-\d{4}\b/g
const IPV6_CANDIDATE_RE = /(?<![\w:.])[0-9a-f:.]*:[0-9a-f:.]*(?![\w:.])/gi
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
const SENSITIVE_KEY_RE = new RegExp(SENSITIVE_KEYS.join('|'), 'i')

function maskIpv6(match: string): string {
  if (isIPv6(match)) return '[ip]'
  const trimmed = match.replace(/\.+$/, '')
  if (trimmed !== match && isIPv6(trimmed))
    return `[ip]${match.slice(trimmed.length)}`
  return match
}

function maskIpv4(match: string): string {
  return match.split('.').every((octet) => Number(octet) <= 255)
    ? '[ip]'
    : match
}

export function scrubText(text: string, secrets: string[] = []): string {
  let out = text.replace(CONNECTION_STRING_RE, '[connection-string]')
  out = out.replace(HEADER_RE, (_match, key: string) => `${key}=[redacted]`)
  out = out.replace(BEARER_RE, 'Bearer [token]')
  out = out.replace(VALUE_RE, (_match, key: string) => `${key}=[redacted]`)
  out = out.replace(RECOVERY_CODE_RE, '[recovery-code]')
  out = out.replace(IPV6_CANDIDATE_RE, maskIpv6)
  out = out.replace(IPV4_RE, maskIpv4)
  for (const secret of secrets) out = out.split(secret).join('[redacted]')
  return out
}

export function scrubUrl(url: string, secrets: string[] = []): string {
  return scrubText(url.replace(/[?#][\s\S]*$/, ''), secrets)
}

// Values under sensitive context keys are masked wherever they appear in the text
export function contextSecrets(
  context: Record<string, unknown> | undefined
): string[] {
  if (!context) return []
  const secrets: string[] = []
  for (const [key, value] of Object.entries(context)) {
    if (
      typeof value === 'string' &&
      value.length >= MIN_SECRET_LENGTH &&
      SENSITIVE_KEY_RE.test(key)
    ) {
      secrets.push(value)
    }
  }
  return secrets
}
