# Test Suite

Focused Vitest unit and integration suite (**149 tests across 21 suites**) covering error fingerprinting, secret scrubbing, ingest validation and rate limiting, atomic alert claiming and Discord formatting, admin authentication and redirects, issue queries and status actions, the copyable AI report, and server-rendered UI states.

All suites run in the Node environment with mocked `pg` pools, `fetch`, `next/headers`, `next/navigation` and `next/cache`. Components are rendered with `renderToStaticMarkup`.

---

## Core Logic Coverage

- **Fingerprinting (`tests/fingerprint.test.ts`, 14)**: Validates `normalize` stripping query strings and fragments and replacing UUIDs (any case), ISO timestamps, hex runs of 8+ characters, ID-like words and remaining digit runs (`'save_v2'` to `'save_v<n>'`), whitespace collapsing and the 300-character cut; `topFrames` keeping the first three app frames, skipping `node_modules` and `node:internal`, and stripping directories and line numbers (`'at submitResult (submitResult.ts)'`); `fingerprint` determinism, stability across differing IDs and line numbers, and sensitivity to app, environment, name and frames; and `buildTitle` with and without a name, cut to `512`.
- **Scrubbing (`tests/scrub.test.ts`, 15)**: Tests IPv4 masking with octet validation (`'999.1.1.1'` and versions untouched), IPv6 masking via `net.isIPv6` with clock times, `Foo::bar` and `file.ts:10:5` untouched and sentence-ending periods kept, `Bearer [token]`, whole-line `Authorization` / `Cookie` / `Set-Cookie` redaction preserving key case, quoted and unquoted secret key-value pairs, word-boundary safety (`mytoken=`, `sessionId=`), recovery codes, `postgres://` and `postgresql://` connection strings, extra context secrets, `scrubUrl` query removal, `contextSecrets` key matching and length threshold, and idempotence.
- **Ingest Schema (`tests/ingestSchema.test.ts`, 12)**: Verifies `parseIngestPayload` defaults (`production`, `error`, `app`), `ALLOWED_APPS` enforcement and slug format rules, new slugs accepted without code changes through the cached schema, required messages, truncation to `FIELD_LIMITS` instead of rejection, unknown enum rejection, dropping oversized (`> 4096` characters) and unserializable contexts, non-object body rejection and unknown key stripping.
- **Secrets and Environment (`tests/secret.test.ts`, 5; `tests/env.test.ts`, 3)**: Tests `safeEqual` across lengths without throwing, `isValidInternalSecret` for null, empty, wrong and exact values and its throw when unconfigured, every required getter naming its variable when unset, and `getAllowedApps` trimming and empty-entry removal.
- **Rate Limiting (`tests/rateLimit.test.ts`, 6)**: Validates `120` ingest calls per slug per minute, separate per-slug budgets, window reset after `60s`, expired window sweeping on every `100th` call, and the `20`-failure login lockout with its one-minute reset.
- **Constants (`tests/constants.test.ts`, 3)**: Checks the `[1, 4, 12, 24]` cooldown ladder and `ALERT_MAX_STEP`, alert colors matching `--color-status-fail` and `--color-status-warning` in `globals.css`, and `APP_CONTEXTS` entries for every production app slug.

---

## Ingest and Alerting Coverage

- **Ingest Route (`tests/ingestRoute.test.ts`, 14)**: Verifies `401` for missing or wrong secrets with no upsert, `400` for oversized bodies with and without `content-length`, invalid JSON and schema failures, `429` on the `121st` request, scrubbed storage (IP, URL query, context secrets), title and fingerprint computed from scrubbed values, re-clipping of values lengthened by scrubbing, null optional fields, `alertSent` reflecting the claim, logged claim failures still returning `200`, upsert failures returning `500 internal_error`, and responses never waiting on dispatch.
- **Issue Upsert (`tests/issues.test.ts`, 2)**: Validates the 11 upsert parameters in column order and the returned row including `created`.
- **Alerts (`tests/alert.test.ts`, 12)**: Tests `claimAlert` parameters (`[id, COOLDOWN_LADDER_HOURS, ALERT_MAX_STEP]`) and null results, `NEW` vs. `RECURRING (+N)` titles and occurrence fields, exact BigInt deltas beyond `Number.MAX_SAFE_INTEGER`, issue links with trailing slashes stripped, red and yellow embed colors, fenced stack descriptions with escaped backticks under `2000` characters, message fallback, optional fields, `1024`-character field values, and `dispatchAlert` never throwing.
- **Discord Webhook (`tests/discord.test.ts`, 6)**: Verifies the single-embed POST with JSON headers and an abort signal, `256` / `2000` / `10` truncation limits, ISO timestamps, and logged failures for non-OK responses, rejected requests and a missing webhook URL.

---

## Admin and Data Access Coverage

- **Issue Queries (`tests/issueQueries.test.ts`, 12)**: Validates `parseListParams` defaults and per-field fallbacks (invalid status, unknown app, page `0`, `1001`, `abc`, `1.5` and array values), `listHref` default omission, zero-filled status counts, positional SQL parameters for each filter combination, `51`-row next-page detection, and row-to-view mapping for lists and details including invalid UUIDs and missing rows.
- **Issue Report (`tests/issueReport.test.ts`, 7)**: Tests the copyable report header and fields, optional lines, registry and fallback app contexts, source-specific questions for `app`, `logwatch` and `ops`, the optional stack section, second-pass scrubbing of stored text and the question placed last.
- **Admin Auth (`tests/adminAuth.test.ts`, 7)**: Verifies the HMAC-SHA256 cookie value never containing the key and changing on rotation, cookie validation across wrong and different-length values, `safeNextPath` accepting same-site paths and rejecting absolute, protocol-relative, backslash, login-loop, CR/LF and overlong values, and `requireAdmin` redirects.
- **Proxy (`tests/proxy.test.ts`, 5)**: Tests pass-through for valid cookies, `307` redirects to `/login` with and without a `next` path, wrong-cookie redirects, and matcher exclusions for the login page, health and internal routes, Next.js assets and the favicon.
- **Auth Actions (`tests/authActions.test.ts`, 9)**: Validates login cookie attributes (`httpOnly`, `secure`, `sameSite: 'strict'`, `path: '/'`, 30-day `maxAge`), redirects to safe `next` paths, unsafe path fallback, invalid and missing keys with preserved `next`, the 20-failure lockout even for a correct key, and logout with and without a valid cookie.
- **Status Action (`tests/issueStatusAction.test.ts`, 4)**: Verifies `requireAdmin` runs before any query, parameterized status updates with `/` and issue page revalidation, rejection of invalid ids and statuses, and all three statuses accepted.

---

## UI Rendering Coverage

- **Badges (`tests/badges.test.tsx`, 2)**: Tests `StatusPill` labels with filled vs. outlined styles and `LevelBadge` text beside an `aria-hidden` dot, so color is never the only signal.
- **Issue List (`tests/issueList.test.tsx`, 5)**: Validates the first-run and filtered empty states, `HH:MM UTC` for today vs. `Mon D` for earlier days, pagination links only when pages exist, and title links to issue pages.
- **Issue Detail (`tests/issueDetail.test.tsx`, 4)**: Verifies Resolve and Ignore vs. Reopen per status, every alert state line (muted, reopens as new, active cooldown, passed cooldown, no cooldown), optional stack and sample fields, and the copy button.
- **Login Form (`tests/loginForm.test.tsx`, 2)**: Tests the invalid-key and rate-limit messages and the hidden `next` field.

---

## Out of Scope

- `scripts/log-watcher.mjs` (starts Docker processes on import), `scripts/report-failure.sh` and the systemd unit.
- App Router pages, the root layout, `not-found.tsx` and `Header.tsx`.
- `CopyIssueButton` clipboard behavior, which needs a browser.
- `IssueFilters.tsx`, whose links are covered through `listHref`.
- `lib/db.ts` pool creation and the health route.