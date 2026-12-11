import { createHash } from 'node:crypto'

const RULES: [RegExp, string][] = [
  [/[?#]\S*/g, ''],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>'],
  [/\d{4}-\d{2}-\d{2}T[\d:.]+Z?/g, '<ts>'],
  [/\b[0-9a-f]{8,}\b/gi, '<hex>'],
  [/\b(?=\w*\d)\w{8,}\b/g, '<id>'],
  [/\d+/g, '<n>']
]

export function normalize(text: string): string {
  let out = text
  for (const [re, to] of RULES) out = out.replace(re, to)
  return out.replace(/\s+/g, ' ').trim().slice(0, 300)
}

export function topFrames(stack = ''): string[] {
  return stack
    .split('\n')
    .filter((l) => /^\s+at\s/.test(l) && !/node_modules|node:internal/.test(l))
    .slice(0, 3)
    .map((l) =>
      normalize(
        l
          .trim()
          .replace(/[^\s()]*[\\/]/g, '')
          .replace(/:\d+:\d+/g, '')
      )
    )
}

export function fingerprint(p: {
  appSlug: string
  environment: string
  name?: string
  message: string
  stack?: string
}): string {
  const parts = [
    p.appSlug,
    p.environment,
    p.name ?? '',
    normalize(p.message),
    ...topFrames(p.stack)
  ]
  return createHash('sha256').update(parts.join('|')).digest('hex')
}

export function buildTitle(name: string | undefined, message: string): string {
  const normalized = normalize(message)
  return (name ? `${name}: ${normalized}` : normalized).slice(0, 512)
}
