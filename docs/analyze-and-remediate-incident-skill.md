# analyze-and-remediate-incident

Analyze current events for an incident, produce a deterministic investigation, and optionally run a mock remediation action.

## Input shape

```ts
type AnalyzeAndRemediateIncidentInput = {
  events: NormalizedEvent[];
  executeAction?: boolean;
};
```

## Output shape

```ts
type AnalyzeAndRemediateIncidentOutput = {
  incident: Incident | null;
  investigation: InvestigationResult | null;
  action: ActionExecutionResult | null;
};
```

## Current implementation notes

- Implemented in `apps/api/src/skills/analyze-and-remediate-incident.ts`.
- Reuses existing backend services for:
  - incident detection
  - investigation
  - action execution
- Current action execution is local and mock-only (in-memory, no external side effects).
- Action decision logic is deterministic; action timestamps come from current runtime time.
- Runtime state is in-memory only (no Redis/database persistence).

## Future sponsor integration notes

- **Redis**: can back runtime event/action state instead of in-memory storage.
- **Nexla**: can provide normalized event input into the skill pipeline.
- **TinyFish**: can execute browser-based remediation or verification actions.
- **WunderGraph**: can expose this skill through a unified API layer.
- **Chainguard**: can secure the runtime image used to host this skill.

These integrations are not implemented in the current version.
