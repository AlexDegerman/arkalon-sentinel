export type AppContext = { name: string; context: string }

const HOSTING =
  'Runs as a Docker container on a single Hetzner VPS behind Caddy.'

export const APP_CONTEXTS: Record<string, AppContext> = {
  network: {
    name: 'Arkalon Network',
    context: `Central identity hub and API for the ecosystem. Next.js 16 App Router, React 19, TypeScript, Server Actions and route handlers, PostgreSQL 17 through pg, Gemini-based AI assistant. ${HOSTING}`
  },
  engine: {
    name: 'Arkalon Engine Demo',
    context: `Public showcase of the Arkalon Engine, a reusable 2.5D game runtime on PixiJS v8. Next.js 16 App Router standalone app, React 19, TypeScript. The page runs a client-side swarm survival demo; the only server code is a health route. No database, identity or Server Actions. ${HOSTING}`
  },
  rps: {
    name: 'RPS League',
    context: `Live prediction game with a 5-second match loop. Two containers: a Next.js 16 frontend and an Express 5 backend (TypeScript, ESM) streaming live events over SSE. PostgreSQL 17 through pg, BigInt economy. ${HOSTING}`
  },
  daily: {
    name: 'Arkalon Daily',
    context: `Daily puzzle platform with HMAC-seeded deterministic puzzles. Next.js 16 App Router, React 19, TypeScript, Zustand 5, Server Actions, PostgreSQL 17 through pg. ${HOSTING}`
  },
  labs: {
    name: 'Arkalon Laboratories',
    context: `Idle incremental game with a BigInt engine and JSONB save state. Next.js 16 App Router, React 19, TypeScript, Zustand 5, PostgreSQL 17 through pg. ${HOSTING}`
  },
  nexus: {
    name: 'Arkalon Nexus',
    context: `Public stats dashboard that collects totals from the other apps over internal HTTP routes every 5 minutes. Next.js 16 App Router, React 19, TypeScript, server-rendered, PostgreSQL 17 through pg. ${HOSTING}`
  },
  ops: {
    name: 'VPS host operations',
    context:
      'Host-level jobs on an Ubuntu 24.04 VPS: a Bash backup script (pg_dump into Backblaze B2 through rclone), cron jobs and Docker containers for every app.'
  }
}

export const FALLBACK_APP_CONTEXT: AppContext = {
  name: 'Arkalon app',
  context: `Part of the Arkalon ecosystem. ${HOSTING}`
}
