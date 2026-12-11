# Arkalon Sentinel

A private, self-hosted error tracker for the Arkalon ecosystem. Every app forwards its server errors to one internal endpoint, a host watcher reports crashed, unhealthy and out-of-memory containers, and host scripts report their own failures. Sentinel groups each error into a single issue, alerts on Discord, and gives the developer a private admin UI to read, resolve and ignore issues without touching a terminal.

It replaces the third-party observability SDK that RPS League used before, so the whole ecosystem now runs without one.

## What it does

- One bug is one issue. Every error is normalized and hashed into a deterministic fingerprint, so a thousand repeats of the same failure become one issue with a count.
- One issue sends at most one message per cooldown step. Alerts follow an escalating ladder of 1 hour, 4 hours, 12 hours and 24 hours, so a noisy failure never floods the channel.
- Resolved issues reopen and alert as new on their next occurrence. Ignored issues keep counting but stay silent. Issues that go quiet for a day restart the ladder.
- Every alert links straight to the page that explains it.

## How it works

**Ingest.** A single internal route validates, scrubs, fingerprints and stores each error. It is guarded by a shared secret compared in constant time, bounded by a body size cap and a per-app rate limit, and never reachable from the public internet.

**Scrubbing.** Nothing secret survives. IP addresses, bearer tokens, secret-named key and value pairs, recovery codes and connection strings are replaced before anything is stored, displayed or sent.

**Atomic alerting.** The right to send an alert is claimed in a single SQL statement, never in application memory, so concurrent errors cannot double-send. Discord dispatch is fire-and-forget, so ingest latency never depends on a slow webhook.

**Capture kit.** Each app adds one small helper and one instrumentation hook. It is additive and fail-silent: inert outside production, short timeout, and it never changes the host app's behavior, response or latency.

**Host watcher.** A small Node service on the VPS tails container logs and listens to Docker events. It reports unexpected exits, unhealthy containers and kernel out-of-memory kills, and it ignores normal deploys. Host scripts such as backups report failures through a tiny shell helper.

**Private admin UI.** A server-rendered interface behind an admin key and a signed cookie. It has an issues list with status and app filters, an issue detail page with Resolve, Ignore and Reopen, and it is usable at 320px. There are no client components and no client state.

**Never reports itself.** Sentinel's own failures go to its console. External uptime monitoring covers Sentinel.

## Engineering notes

- Counters are 64-bit integers kept as strings at every boundary and compared with BigInt, so precision is never lost.
- The cooldown ladder is a single constant that feeds the claim query, so the code and the SQL cannot drift apart.
- Every in-memory structure has a defined bound and eviction rule.
- The admin cookie holds a keyed hash, never the key, so rotating the key invalidates every session.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, PostgreSQL 17, zod 4, Docker, Caddy, GitHub Actions, Hetzner VPS.