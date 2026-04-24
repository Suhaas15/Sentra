import type {
  Incident,
  InvestigationResult,
  NormalizedEvent
} from "@sentra/shared";

export function investigateIncident(
  incident: Incident | null,
  _events: NormalizedEvent[]
): InvestigationResult | null {
  if (!incident) {
    return null;
  }

  return {
    summary:
      "Sentra detected elevated latency and timeout errors for the API service.",
    rootCause:
      "The most likely cause is API request saturation causing intermittent timeout responses.",
    confidence: 0.91,
    recommendedAction: "restart_service"
  };
}
