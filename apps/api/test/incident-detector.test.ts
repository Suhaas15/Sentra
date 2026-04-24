import type { NormalizedEvent } from "@sentra/shared";
import { describe, expect, it } from "vitest";
import { detectCurrentIncident } from "../src/incident-detector";

function makeEvent(
  id: string,
  severity: NormalizedEvent["severity"],
  timestamp: string
): NormalizedEvent {
  return {
    id,
    source: "simulator",
    message: `event ${id}`,
    severity,
    timestamp,
    service: "sentra-api",
    eventType: "log",
    metadata: {}
  };
}

describe("detectCurrentIncident", () => {
  it("returns null when there are no error events", () => {
    const events: NormalizedEvent[] = [
      makeEvent("evt-1", "info", "2026-04-23T12:00:00Z"),
      makeEvent("evt-2", "warning", "2026-04-23T12:01:00Z")
    ];

    const incident = detectCurrentIncident(events);

    expect(incident).toBeNull();
  });

  it("returns an incident when events contain an error", () => {
    const events: NormalizedEvent[] = [
      makeEvent("evt-1", "info", "2026-04-23T12:00:00Z"),
      makeEvent("evt-2", "error", "2026-04-23T12:01:00Z")
    ];

    const incident = detectCurrentIncident(events);

    expect(incident).not.toBeNull();
  });

  it("uses the timestamp of the first error event for detectedAt", () => {
    const events: NormalizedEvent[] = [
      makeEvent("evt-1", "warning", "2026-04-23T12:00:00Z"),
      makeEvent("evt-2", "error", "2026-04-23T12:01:00Z"),
      makeEvent("evt-3", "error", "2026-04-23T12:05:00Z")
    ];

    const incident = detectCurrentIncident(events);

    expect(incident?.detectedAt).toBe("2026-04-23T12:01:00Z");
  });

  it("returns deterministic incident field values", () => {
    const events: NormalizedEvent[] = [
      makeEvent("evt-1", "error", "2026-04-23T12:10:00Z")
    ];

    const incident = detectCurrentIncident(events);

    expect(incident).toEqual({
      incidentId: "inc-sentra-api-latency",
      title: "Sentra API latency incident",
      status: "active",
      severity: "high",
      detectedAt: "2026-04-23T12:10:00Z"
    });
  });
});
