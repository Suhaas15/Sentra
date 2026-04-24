import type { Incident, NormalizedEvent } from "@sentra/shared";

export function detectCurrentIncident(
  events: NormalizedEvent[]
): Incident | null {
  const firstErrorEvent = events.find((event) => event.severity === "error");

  if (!firstErrorEvent) {
    return null;
  }

  return {
    incidentId: "inc-sentra-api-latency",
    title: "Sentra API latency incident",
    status: "active",
    severity: "high",
    detectedAt: firstErrorEvent.timestamp
  };
}
