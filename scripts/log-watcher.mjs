import { spawn } from 'node:child_process'
import readline from 'node:readline'

const BASE_URL = process.env.SENTINEL_URL ?? 'http://127.0.0.1:3010'
const SECRET = process.env.INTERNAL_SERVICE_SECRET
const LOG_TARGETS = {
  'arkalon-network': 'network',
  'arkalon-daily': 'daily',
  'arkalon-labs': 'labs',
  'arkalon-nexus': 'nexus',
  'arkalon-engine': 'engine',
  'rps-league-frontend': 'rps',
  'rps-league-backend': 'rps'
}
const EVENT_TARGETS = {
  ...LOG_TARGETS,
  postgres: 'ops',
  caddy: 'ops'
}
const ERROR_RE =
  /(error|fatal|unhandled|uncaught|exception|ECONNREFUSED|ETIMEDOUT|ENOMEM|out of memory)/i
const IGNORE_RE =
  /(\b0 errors?\b|\bno errors?\b|ResizeObserver|Error response from daemon|Cannot connect to the Docker daemon)/i

let windowStart = Date.now()
let sentInWindow = 0
const allow = () => {
  if (Date.now() - windowStart > 60000) {
    windowStart = Date.now()
    sentInWindow = 0
  }
  return ++sentInWindow <= 60
}

async function send(appSlug, container, message, level, name, stack = '') {
  if (!allow()) return
  try {
    await fetch(`${BASE_URL}/api/internal/ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': SECRET
      },
      body: JSON.stringify({
        appSlug,
        environment: 'production',
        source: 'logwatch',
        level,
        name,
        message: message.slice(0, 2000),
        stack: stack.slice(0, 8000),
        component: container
      }),
      signal: AbortSignal.timeout(5000)
    })
  } catch (err) {
    console.error('send failed:', err.message)
  }
}

function watchLogs(container, appSlug) {
  const child = spawn('docker', [
    'logs',
    '-f',
    '--since',
    new Date().toISOString(),
    container
  ])
  let buf = []
  let timer = null
  const flush = () => {
    timer = null
    if (!buf.length) return
    const [first, ...rest] = buf
    buf = []
    send(appSlug, container, first, 'error', 'ContainerLog', rest.join('\n'))
  }
  const onLine = (line) => {
    const continuation = buf.length > 0 && /^\s+at\s/.test(line)
    const match = ERROR_RE.test(line) && !IGNORE_RE.test(line)
    if (!match && !continuation) return
    if (match && !continuation && buf.length) flush()
    buf.push(line)
    clearTimeout(timer)
    timer = setTimeout(flush, 300)
  }
  for (const stream of [child.stdout, child.stderr]) {
    readline.createInterface({ input: stream }).on('line', onLine)
  }
  child.on('close', () => {
    flush()
    setTimeout(() => watchLogs(container, appSlug), 5000)
  })
}

const lastKill = new Map()

function watchEvents() {
  const args = [
    'events',
    '--filter',
    'type=container',
    '--format',
    '{{json .}}'
  ]
  for (const e of ['kill', 'die', 'oom', 'health_status'])
    args.push('--filter', `event=${e}`)
  const child = spawn('docker', args)
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    let ev
    try {
      ev = JSON.parse(line)
    } catch {
      return
    }
    const name = ev.Actor?.Attributes?.name
    const appSlug = EVENT_TARGETS[name]
    if (!appSlug) return
    const action = ev.Action ?? ev.status ?? ''
    if (action === 'kill') {
      lastKill.set(name, Date.now())
      return
    }
    if (action === 'oom') {
      send(
        appSlug,
        name,
        `Container ${name} was killed by the OOM killer`,
        'fatal',
        'ContainerOOM'
      )
      return
    }
    if (action.startsWith('health_status') && action.includes('unhealthy')) {
      send(
        appSlug,
        name,
        `Container ${name} is unhealthy`,
        'fatal',
        'ContainerUnhealthy'
      )
      return
    }
    if (action === 'die') {
      const code = ev.Actor?.Attributes?.exitCode
      const requested = Date.now() - (lastKill.get(name) ?? 0) < 30000
      if (!requested && code !== '0') {
        send(
          appSlug,
          name,
          `Container ${name} exited with code ${code}`,
          'fatal',
          'ContainerExit'
        )
      }
    }
  })
  child.on('close', () => setTimeout(watchEvents, 5000))
}

for (const [container, appSlug] of Object.entries(LOG_TARGETS))
  watchLogs(container, appSlug)
watchEvents()
