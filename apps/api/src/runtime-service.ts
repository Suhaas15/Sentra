import type {
  ActionExecutionResult,
  Incident,
  InvestigationResult,
  NormalizedEvent
} from "@sentra/shared";
import {
  clearActionHistory,
  executeRecommendedAction,
  getActionHistory
} from "./action-execution-service";
import { fetchNexlaEvents } from "./adapters/nexla-event-ingestion";
import { detectCurrentIncident } from "./incident-detector";
import { investigateIncident } from "./investigation-service";
import { providerConfig } from "./provider-config";
import { getEvents, resetSimulator, triggerIncident } from "./simulator";

const scenario = "sentra-api latency incident";

export async function getCurrentEvents(): Promise<NormalizedEvent[]> {
  if (providerConfig.eventIngestionProvider === "nexla") {
    return await fetchNexlaEvents();
  }

  return getEvents();
}

export async function getCurrentIncident(): Promise<Incident | null> {
  const events = await getCurrentEvents();
  return detectCurrentIncident(events);
}

export async function getCurrentInvestigation(): Promise<InvestigationResult | null> {
  const events = await getCurrentEvents();
  const incident = await getCurrentIncident();
  return investigateIncident(incident, events);
}

export async function executeCurrentRecommendedAction(): Promise<
  ActionExecutionResult | null
> {
  const investigation = await getCurrentInvestigation();
  return await executeRecommendedAction(investigation);
}

export function getCurrentActionHistory(): ActionExecutionResult[] {
  return getActionHistory();
}

export function clearCurrentActionHistory(): void {
  clearActionHistory();
}

export function triggerIncidentScenario(): {
  scenario: string;
  totalEvents: number;
} {
  const events = triggerIncident();
  return { scenario, totalEvents: events.length };
}

export function resetRuntime(): { totalEvents: number } {
  const events = resetSimulator();
  clearActionHistory();
  return { totalEvents: events.length };
}
