import type {
  ActionExecutionResult,
  Incident,
  InvestigationResult,
  NormalizedEvent,
  RawEvent
} from "./schemas";
import {
  ActionExecutionResultSchema,
  IncidentSchema,
  InvestigationResultSchema,
  NormalizedEventSchema,
  RawEventSchema
} from "./schemas";

export const rawEventFixture: RawEvent = RawEventSchema.parse({
  id: "evt-1001",
  source: "sentra-api",
  message: "API latency exceeded threshold",
  severity: "warning",
  timestamp: "2026-04-23T11:00:00Z"
});

export const normalizedEventFixture: NormalizedEvent =
  NormalizedEventSchema.parse({
    id: "evt-1001",
    source: "sentra-api",
    message: "API latency exceeded threshold",
    severity: "warning",
    timestamp: "2026-04-23T11:00:00Z",
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      endpoint: "/health",
      region: "us-east-1"
    }
  });

export const incidentFixture: Incident = IncidentSchema.parse({
  incidentId: "inc-5001",
  title: "Sentra API elevated latency",
  status: "investigating",
  severity: "high",
  detectedAt: "2026-04-23T11:01:00Z"
});

export const investigationResultFixture: InvestigationResult =
  InvestigationResultSchema.parse({
    summary: "Cache miss spike increased response times",
    rootCause: "Stale cache after deploy",
    confidence: 0.88,
    recommendedAction: "clear_cache"
  });

export const actionExecutionResultFixture: ActionExecutionResult =
  ActionExecutionResultSchema.parse({
    actionType: "clear_cache",
    status: "success",
    startedAt: "2026-04-23T11:03:00Z",
    completedAt: "2026-04-23T11:04:00Z",
    resultMessage: "Cache cleared and latency returned to normal"
  });
