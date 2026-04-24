import type { NormalizedEvent } from "@sentra/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { clearActionHistory } from "../src/action-execution-service";
import { analyzeAndRemediateIncident } from "../src/skills/analyze-and-remediate-incident";

const baselineEvents: NormalizedEvent[] = [
  {
    id: "evt-baseline-1",
    source: "simulator",
    message: "Health checks passing",
    severity: "info",
    timestamp: "2026-04-24T00:00:00Z",
    service: "sentra-api",
    eventType: "log",
    metadata: {}
  }
];

const incidentEvents: NormalizedEvent[] = [
  {
    id: "evt-incident-1",
    source: "simulator",
    message: "Timeout responses detected",
    severity: "error",
    timestamp: "2026-04-24T00:01:00Z",
    service: "sentra-api",
    eventType: "alert",
    metadata: {}
  }
];

describe("analyzeAndRemediateIncident", () => {
  beforeEach(() => {
    clearActionHistory();
  });

  it("returns null incident/investigation/action for baseline non-error events", async () => {
    const result = await analyzeAndRemediateIncident({
      events: baselineEvents
    });

    expect(result.incident).toBeNull();
    expect(result.investigation).toBeNull();
    expect(result.action).toBeNull();
  });

  it("returns incident+investigation and null action when executeAction is false", async () => {
    const result = await analyzeAndRemediateIncident({
      events: incidentEvents,
      executeAction: false
    });

    expect(result.incident).not.toBeNull();
    expect(result.investigation).not.toBeNull();
    expect(result.action).toBeNull();
  });

  it("returns incident+investigation+success action when executeAction is true", async () => {
    const result = await analyzeAndRemediateIncident({
      events: incidentEvents,
      executeAction: true
    });

    expect(result.incident).not.toBeNull();
    expect(result.investigation).not.toBeNull();
    expect(result.action).not.toBeNull();
    expect(result.action?.status).toBe("success");
    expect(result.action?.actionType).toBe("restart_service");
  });
});
