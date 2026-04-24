# Sponsor Integration Checklist

## Redis
- **Intended use:** Sentra operational memory layer for incident response context.
- **Current status:** implemented as an optional runtime store provider.
- **What it stores:** recent events and remediation action history.
- **Context engineering role:** Sentra builds an agent context packet from this memory via `/context/current`.
- **How to enable Redis mode:** set `RUNTIME_STORE_PROVIDER=redis` and `REDIS_URL`.
- **Fallback behavior:** memory mode remains the default provider when Redis mode is not enabled.

## Nexla
- **Intended use:** ingest and normalize production events.
- **Current status:** placeholder only; no real Nexla ingestion flow is connected.
- **Hackathon-day task:** replace simulator input with Nexla-fed events or add a Nexla ingestion endpoint.

## TinyFish
- **Intended use:** verify remediation on a live web health/status URL (browser-based verification path).
- **Current status:** adapter shell implemented; real Web Agent API call is pending until API key/API call details are added.
- **How to enable TinyFish mode:** set `WEB_ACTION_PROVIDER=tinyfish`, `TINYFISH_API_KEY`, and `TINYFISH_VERIFY_URL`.
- **Fallback behavior:** mock action execution remains the default behavior when TinyFish mode is not enabled.
- **Hackathon-day task:** connect the TinyFish adapter to a real Web Agent API call and validate against a live target URL.

## WunderGraph
- **Intended use:** unified API and orchestration layer for Sentra runtime and skills.
- **Current status:** documentation placeholder only; current runtime uses Express directly.
- **Hackathon-day task:** expose Sentra endpoints and skill through WunderGraph.

## Chainguard
- **Intended use:** secure runtime/container image base.
- **Current status:** env placeholder only; no Chainguard-based build/runtime setup yet.
- **Hackathon-day task:** build and run using a Chainguard image if feasible within hackathon constraints.

> Note: Sponsor integrations are in partial/placeholder state. No full production sponsor integration is complete yet.
