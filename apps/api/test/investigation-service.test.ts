import type { Incident, NormalizedEvent } from "@sentra/shared";
import { describe, expect, it } from "vitest";
import { investigateIncident } from "../src/investigation-service";

const sampleIncident: Incident = {
  incidentId: "inc-sentra-api-latency",
  title: "Sentra API latency incident",
  status: "active",
  severity: "high",
  detectedAt: "2026-04-23T12:04:00Z"
};

const sampleEvents: NormalizedEvent[] = [
  {
    id: "evt-incident-001",
    source: "metrics-agent",
    message: "Latency increased to 320ms",
    severity: "error",
    timestamp: "2026-04-23T12:04:00Z",
    service: "sentra-api",
    eventType: "alert",
    metadata: {}
  }
];

describe("investigateIncident", () => {
  it("returns null when incident is null", () => {
    const result = investigateIncident(null, sampleEvents);

    expect(result).toBeNull();
  });

  it("returns an InvestigationResult when incident exists", () => {
    const result = investigateIncident(sampleIncident, sampleEvents);

    expect(result).not.toBeNull();
  });

  it("returns the expected deterministic summary", () => {
    const result = investigateIncident(sampleIncident, sampleEvents);

    expect(result?.summary).toBe(
      "Sentra detected elevated latency and timeout errors for the API service."
    );
  });

  it("returns confidence 0.91", () => {
    const result = investigateIncident(sampleIncident, sampleEvents);

    expect(result?.confidence).toBe(0.91);
  });

  it("returns recommendedAction restart_service", () => {
    const result = investigateIncident(sampleIncident, sampleEvents);

    expect(result?.recommendedAction).toBe("restart_service");
  });
});
