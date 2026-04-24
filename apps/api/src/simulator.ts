import type { NormalizedEvent } from "@sentra/shared";
import { getRuntimeStore, initializeRuntimeStore } from "./runtime-store";

const service = "sentra-api";
const scenario = "sentra-api latency incident";

const baselineEvents: NormalizedEvent[] = [
  {
    id: "evt-baseline-001",
    source: "api-gateway",
    message: "Health checks passing",
    severity: "info",
    timestamp: "2026-04-23T12:00:00Z",
    service,
    eventType: "log",
    metadata: { endpoint: "/health" }
  },
  {
    id: "evt-baseline-002",
    source: "metrics-agent",
    message: "Latency stable at 45ms",
    severity: "info",
    timestamp: "2026-04-23T12:01:00Z",
    service,
    eventType: "metric",
    metadata: { p95LatencyMs: 45 }
  },
  {
    id: "evt-baseline-003",
    source: "metrics-agent",
    message: "Error rate stable at 0.2%",
    severity: "info",
    timestamp: "2026-04-23T12:02:00Z",
    service,
    eventType: "metric",
    metadata: { errorRate: 0.2 }
  }
];

const incidentEvents: NormalizedEvent[] = [
  {
    id: "evt-incident-001",
    source: "metrics-agent",
    message: "Latency increased to 320ms",
    severity: "warning",
    timestamp: "2026-04-23T12:03:00Z",
    service,
    eventType: "alert",
    metadata: { p95LatencyMs: 320, thresholdMs: 200 }
  },
  {
    id: "evt-incident-002",
    source: "api-gateway",
    message: "Intermittent timeout responses detected",
    severity: "error",
    timestamp: "2026-04-23T12:04:00Z",
    service,
    eventType: "log",
    metadata: { timeoutCount: 12, windowMinutes: 5 }
  },
  {
    id: "evt-incident-003",
    source: "incident-engine",
    message: "Sentra API latency incident triggered",
    severity: "error",
    timestamp: "2026-04-23T12:05:00Z",
    service,
    eventType: "alert",
    metadata: { scenario }
  }
];

function ensureRuntimeInitialized(): void {
  if (getRuntimeStore().getEvents().length === 0) {
    initializeRuntimeStore(baselineEvents);
  }
}

export function getEvents(): NormalizedEvent[] {
  ensureRuntimeInitialized();
  return getRuntimeStore().getEvents();
}

export function triggerIncident(): NormalizedEvent[] {
  ensureRuntimeInitialized();
  const runtimeStore = getRuntimeStore();
  const nextEvents = [...runtimeStore.getEvents(), ...incidentEvents];
  runtimeStore.setEvents(nextEvents);
  return getEvents();
}

export function resetSimulator(): NormalizedEvent[] {
  ensureRuntimeInitialized();
  getRuntimeStore().setEvents(baselineEvents);
  return getEvents();
}
