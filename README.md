# Sentra

**Autonomous incident response, without the 3 a.m. panic spiral.**

Sentra is a hackathon-style **AI ops command center**: a Next.js dashboard talks to a TypeScript API that simulates (and optionally connects to) real production signals, detects incidents, runs a mock investigation, executes remediation, and can verify outcomes—while staying honest about what’s “real” vs. wired for demo day.

If you’ve ever wanted a **single screen** that screams *“we know what broke, we’re on it, here’s the paper trail”*—welcome aboard.

---

## Why this exists

Production breaks are messy: logs everywhere, on-call pages, half-written runbooks, and that one tab with seventeen Grafana charts. Sentra is a **thin, end-to-end slice** of the *idea*: ingest signals → notice something’s wrong → reason about it → act → verify → **publish a report** you could actually show a judge, a customer, or a judgey customer.

It’s not magic. It’s **deterministic mocks + clear boundaries** so you can swap in Redis, Nexla, TinyFish, or your own stack without renaming the product every two weeks.

---

## What you get (at a glance)

| Layer | Vibe |
|--------|------|
| **Web** (`apps/web`) | Dark “command center” UI: live-ish event stream, pipeline strip, incident + investigation + remediation, sponsor cards. |
| **API** (`apps/api`) | Express: health, events, incident detection, investigation, actions, context, `cited.md` report, optional Nexla/TinyFish/Redis hooks. |
| **Shared** (`packages/shared`) | Zod schemas, fixtures, API types, agent context types—**one source of shape truth** for web + API. |

---

## Quick start

**Requirements:** Node 20+ (or thereabouts) and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/Suhaas15/Sentra.git
cd Sentra
pnpm install
cp .env.example .env   # optional: fill in sponsor keys for optional integrations
```

**Run everything (web + API):**

```bash
pnpm dev
```

- **Web:** [http://localhost:3000](http://localhost:3000) (uses `NEXT_PUBLIC_API_BASE_URL` or defaults to `http://localhost:3001`)
- **API:** [http://localhost:3001](http://localhost:3001) — try `GET /health`

**The usual suspects:**

```bash
pnpm build      # all packages
pnpm typecheck  # TypeScript, no emit
pnpm test       # Vitest in shared + API
```

---

## A tour of the happy path (try this)

1. Open the dashboard. You should see API connectivity and a calm baseline.
2. Hit **Trigger incident**—new events show up, severity ticks up, an incident appears.
3. **Investigation** fills in (mock, but convincing).
4. **Execute recommended action**—remediation entries land in the timeline; optional TinyFish mode adds verification text when enabled server-side.
5. Open **cited.md** from the UI—markdown report with grounded “sources” and current runtime snapshot.

If something fails, the UI is supposed to **say so** ( disconnected API, empty feed, etc. ). Boring error handling is a feature.

---

## Repo layout

```
apps/web          Next.js dashboard (the glowy one)
apps/api          Express + runtime services + adapters
packages/shared   Schemas, types, fixtures
docs/             Skill notes + sponsor integration checklist
```

---

## Configuration (the short version)

Copy `.env.example` → `.env`. Highlights:

- **Runtime store:** in-memory by default; Redis when `RUNTIME_STORE_PROVIDER=redis` + `REDIS_URL`.
- **Event ingestion:** simulator default; Nexla path when `EVENT_INGESTION_PROVIDER=nexla` (and related envs).
- **Web verification:** TinyFish when `WEB_ACTION_PROVIDER=tinyfish` and the TinyFish env vars are set.
- **Nexla query-back:** `NEXLA_FEED_URL` for the Data Feed / sync URL pattern (no secrets in the README—use env).

**Never commit `.env`.** It’s gitignored. `.env.example` is the map, not the treasure.

---

## Sponsors & integrations (where the stickers go)

The dashboard calls out **Redis**, **Nexla**, **TinyFish**, and **cited.md** on purpose: they’re the story of *memory*, *ingestion*, *open-web verification*, and *auditable output*. The code uses adapter-style boundaries so “demo mode” and “sponsor mode” don’t require a full rewrite.

Details live in `docs/sponsor-integration-checklist.md` if you’re actually integrating on hackathon day.

---

## Tech stack (honest edition)

- **pnpm** workspaces  
- **Next.js** + React (dashboard)  
- **Express** (API)  
- **TypeScript** everywhere that matters  
- **Zod** (shared models)  
- **Vitest** (tests)  

No giant framework zoo—just enough to ship a credible vertical slice.

---

## Contributing / hacking on it

1. `pnpm test` before you push.  
2. Keep API contracts stable if the web already depends on them.  
3. If you add env vars, update `.env.example` and the checklist doc.  

---

## License

This project is open for learning and demo use. If you add a `LICENSE` file later, update this section—*future you* will thank *past you*.

---

## Links

- **Repository:** [github.com/Suhaas15/Sentra](https://github.com/Suhaas15/Sentra)

---

<p align="center">
  <strong>Sentra</strong> — stay calm, read the report, then fix the thing.<br/>
  <sub>Built for demos, designed like you mean it.</sub>
</p>
