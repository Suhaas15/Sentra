import cors from "cors";
import express from "express";
import type { NormalizedEvent } from "@sentra/shared";
import { APP_NAME } from "@sentra/shared";
import { createRedisRuntimeStore } from "./adapters/redis-runtime-store";
import { buildCitedMarkdownReport } from "./cited-report-service";
import { buildCurrentAgentContext } from "./context-service";
import { providerConfig } from "./provider-config";
import { setRuntimeStore } from "./runtime-store";
import {
  clearCurrentActionHistory,
  executeCurrentRecommendedAction,
  getCurrentActionHistory,
  getCurrentEvents,
  getCurrentIncident,
  getCurrentInvestigation,
  resetRuntime,
  triggerIncidentScenario
} from "./runtime-service";
import { analyzeAndRemediateIncident } from "./skills/analyze-and-remediate-incident";

const app = express();
const port = Number(process.env.PORT ?? 3001);
const service = "sentra-api";

const SEVERITY_VALUES = new Set<NormalizedEvent["severity"]>([
  "info",
  "warning",
  "error"
]);
const EVENT_TYPE_VALUES = new Set<NormalizedEvent["eventType"]>([
  "log",
  "metric",
  "alert"
]);

function isValidSeverity(value: unknown): value is NormalizedEvent["severity"] {
  return typeof value === "string" && SEVERITY_VALUES.has(value as NormalizedEvent["severity"]);
}

function isValidEventType(value: unknown): value is NormalizedEvent["eventType"] {
  return typeof value === "string" && EVENT_TYPE_VALUES.has(value as NormalizedEvent["eventType"]);
}

function isCompleteNormalizedShape(record: Record<string, unknown>): boolean {
  return (
    typeof record.id === "string" &&
    typeof record.source === "string" &&
    typeof record.message === "string" &&
    isValidSeverity(record.severity) &&
    typeof record.timestamp === "string" &&
    typeof record.service === "string" &&
    isValidEventType(record.eventType)
  );
}

/**
 * Merges original metadata; optionally attaches the Nexla wrapper for traceability.
 */
function buildPreservedFromSentraEvent(
  inner: Record<string, unknown>,
  nexlaWrapper?: Record<string, unknown>
): NormalizedEvent {
  const innerMeta = inner.metadata as Record<string, unknown> | undefined;
  const baseMeta =
    innerMeta && typeof innerMeta === "object" && !Array.isArray(innerMeta)
      ? { ...innerMeta }
      : {};

  if (nexlaWrapper && Object.keys(nexlaWrapper).length > 0) {
    return {
      id: String(inner.id),
      source: String(inner.source),
      message: String(inner.message),
      severity: inner.severity as NormalizedEvent["severity"],
      timestamp: String(inner.timestamp),
      service: String(inner.service),
      eventType: inner.eventType as NormalizedEvent["eventType"],
      metadata: { ...baseMeta, raw: nexlaWrapper }
    };
  }

  return {
    id: String(inner.id),
    source: String(inner.source),
    message: String(inner.message),
    severity: inner.severity as NormalizedEvent["severity"],
    timestamp: String(inner.timestamp),
    service: String(inner.service),
    eventType: inner.eventType as NormalizedEvent["eventType"],
    metadata: baseMeta
  };
}

/**
 * Picks a full Sentra event from the record or from `metadata.raw` (Nexla nesting).
 */
function tryResolveCompleteSentraEvent(
  record: Record<string, unknown>,
  nexlaWrapper?: Record<string, unknown>
): NormalizedEvent | null {
  if (isCompleteNormalizedShape(record)) {
    return buildPreservedFromSentraEvent(record, nexlaWrapper);
  }

  const meta = record.metadata;
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    const raw = (meta as Record<string, unknown>).raw;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const inner = raw as Record<string, unknown>;
      if (isCompleteNormalizedShape(inner)) {
        return buildPreservedFromSentraEvent(
          inner,
          nexlaWrapper ?? record
        );
      }
    }
  }

  return null;
}

function mapSeverity(type: unknown, message: unknown): NormalizedEvent["severity"] {
  const typeValue = String(type ?? "").toLowerCase();
  const messageValue = String(message ?? "").toLowerCase();

  if (typeValue.includes("failure") || messageValue.includes("error")) {
    return "error";
  }

  if (typeValue.includes("success")) {
    return "info";
  }

  return "warning";
}

function withNexlaIdPrefix(id: string, fallback: string): string {
  const base = id || fallback;
  if (base.startsWith("nexla-")) {
    return base;
  }
  return `nexla-${base}`;
}

function toNormalizedQueryEvent(
  record: Record<string, unknown>,
  index: number
): NormalizedEvent {
  const type = String(record.type ?? "");
  const message = String(record.message ?? "Nexla query-back event");
  const inferredSeverity = mapSeverity(type, message);
  const severity = isValidSeverity(record.severity)
    ? record.severity
    : inferredSeverity;

  const idStr = withNexlaIdPrefix(
    String(record.id ?? ""),
    `sync-${index}`
  );
  const source = String(record.source ?? "nexla");
  const timestamp = String(
    record.timestamp ?? record.created_at ?? new Date(0).toISOString()
  );

  const existingMeta =
    record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata)
      ? (record.metadata as Record<string, unknown>)
      : {};

  return {
    id: idStr,
    source,
    message,
    severity,
    timestamp,
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      ...existingMeta,
      type: type || null,
      resource_type: record.resource_type ?? null,
      resource_id: record.resource_id ?? null,
      raw: record
    }
  };
}

function extractAndNormalizeNexlaItem(
  item: Record<string, unknown>,
  index: number
): NormalizedEvent {
  const outer = item;
  let body: Record<string, unknown> = item;

  if ("raw_message" in item) {
    const rawMessage = item.raw_message;
    if (rawMessage && typeof rawMessage === "object" && !Array.isArray(rawMessage)) {
      body = rawMessage as Record<string, unknown>;
    }
  }

  const fromBody = tryResolveCompleteSentraEvent(body, outer);
  if (fromBody) {
    return fromBody;
  }

  const fromItem = tryResolveCompleteSentraEvent(outer, outer);
  if (fromItem) {
    return fromItem;
  }

  return toNormalizedQueryEvent(body, index);
}

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  })
);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service });
});

app.get("/events", async (_req, res) => {
  const events = await getCurrentEvents();
  res.json({ events });
});

app.get("/nexla/source/events", async (_req, res) => {
  const events = await getCurrentEvents();
  const sourceEvents = events.map((event) => ({
    ...event,
    source: "sentra-redis",
    metadata: {
      ...event.metadata,
      nexlaSource: true
    }
  }));

  res.json({ events: sourceEvents });
});

app.get("/nexla/query/latest", async (_req, res) => {
  const feedUrl = process.env.NEXLA_FEED_URL;

  if (!feedUrl) {
    res.json({
      events: [],
      error: "Failed to fetch Nexla data"
    });
    return;
  }

  try {
    const response = await fetch(feedUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: "{}"
    });

    if (!response.ok) {
      throw new Error(`Nexla sync request failed with ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    const baseRecords = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { records?: unknown[] })?.records)
        ? ((payload as { records: unknown[] }).records ?? [])
        : payload
          ? [payload]
          : [];

    const objectRecords = baseRecords
      .map((item) =>
        item && typeof item === "object" && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : null
      )
      .filter((item): item is Record<string, unknown> => item !== null);

    const events = objectRecords.map((item, i) => extractAndNormalizeNexlaItem(item, i));
    res.json({
      events,
      source: "nexla"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[nexla] Query latest failed: ${message}`);
    res.json({
      events: [],
      error: "Failed to fetch Nexla data"
    });
  }
});

app.get("/incident/current", async (_req, res) => {
  const incident = await getCurrentIncident();
  res.json({ incident });
});

app.get("/investigation/current", async (_req, res) => {
  const investigation = await getCurrentInvestigation();
  res.json({ investigation });
});

app.post("/actions/execute", async (_req, res) => {
  const action = await executeCurrentRecommendedAction();
  res.json({ action });
});

app.get("/actions/history", (_req, res) => {
  res.json({ actions: getCurrentActionHistory() });
});

app.post("/actions/clear", (_req, res) => {
  clearCurrentActionHistory();
  res.json({ ok: true });
});

app.post("/simulator/trigger", (_req, res) => {
  const { scenario, totalEvents } = triggerIncidentScenario();
  res.json({
    ok: true,
    scenario,
    totalEvents
  });
});

app.post("/simulator/reset", (_req, res) => {
  const { totalEvents } = resetRuntime();
  res.json({
    ok: true,
    totalEvents
  });
});

app.post("/skills/analyze-and-remediate-incident/run", async (_req, res) => {
  const output = await analyzeAndRemediateIncident({
    events: await getCurrentEvents(),
    executeAction: true
  });
  res.json(output);
});

app.get("/context/current", async (_req, res) => {
  const context = await buildCurrentAgentContext();
  res.json({ context });
});

app.get("/cited.md", async (_req, res) => {
  const report = await buildCitedMarkdownReport();
  res.type("text/markdown").send(report);
});

app.get("/sponsors/status", (_req, res) => {
  res.json({
    sponsors: {
      redis: {
        enabled: providerConfig.runtimeStoreProvider === "redis",
        role: "Operational memory and context engineering",
        keys: ["sentra:events", "sentra:actions"]
      },
      tinyfish: {
        enabled: providerConfig.webActionProvider === "tinyfish",
        role: "Open-web remediation verification",
        verificationTarget: process.env.TINYFISH_VERIFY_URL ?? null
      },
      nexla: {
        enabled: providerConfig.eventIngestionProvider === "nexla",
        role: "Real-time event ingestion pipeline",
        flowId: "600625",
        sourceId: "120385",
        nexsetId: process.env.NEXLA_NEXSET_ID ?? null,
        queryBackEnabled: Boolean(
          process.env.NEXLA_API_KEY && process.env.NEXLA_NEXSET_ID
        )
      },
      citedMd: {
        enabled: true,
        role: "Published agent output and citations",
        path: "/cited.md"
      }
    }
  });
});

async function bootstrapAndStart(): Promise<void> {
  if (providerConfig.runtimeStoreProvider === "redis") {
    if (!process.env.REDIS_URL) {
      throw new Error(
        "RUNTIME_STORE_PROVIDER is set to redis but REDIS_URL is missing."
      );
    }

    const redisStore = await createRedisRuntimeStore();
    setRuntimeStore(redisStore);
  }

  app.listen(port, () => {
    console.log(`${APP_NAME} API listening on http://localhost:${port}`);
  });
}

void bootstrapAndStart().catch((error) => {
  console.error("[startup] Failed to initialize runtime store provider:", error);
  process.exit(1);
});
