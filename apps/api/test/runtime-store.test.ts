import type { ActionExecutionResult, NormalizedEvent } from "@sentra/shared";
import { describe, expect, it } from "vitest";
import { createInMemoryRuntimeStore } from "../src/runtime-store";

const initialEvents: NormalizedEvent[] = [
  {
    id: "evt-initial-1",
    source: "simulator",
    message: "Initial event",
    severity: "info",
    timestamp: "2026-04-24T00:00:00Z",
    service: "sentra-api",
    eventType: "log",
    metadata: {}
  }
];

const replacementEvents: NormalizedEvent[] = [
  {
    id: "evt-replacement-1",
    source: "simulator",
    message: "Replacement event",
    severity: "warning",
    timestamp: "2026-04-24T00:01:00Z",
    service: "sentra-api",
    eventType: "metric",
    metadata: {}
  }
];

const sampleActions: ActionExecutionResult[] = [
  {
    actionType: "restart_service",
    status: "success",
    startedAt: "2026-04-24T00:02:00Z",
    completedAt: "2026-04-24T00:02:00Z",
    resultMessage: "Service restart completed successfully."
  }
];

describe("createInMemoryRuntimeStore", () => {
  it("initializes with provided events", () => {
    const store = createInMemoryRuntimeStore(initialEvents);

    expect(store.getEvents()).toEqual(initialEvents);
  });

  it("setEvents replaces current events", () => {
    const store = createInMemoryRuntimeStore(initialEvents);

    store.setEvents(replacementEvents);

    expect(store.getEvents()).toEqual(replacementEvents);
  });

  it("getActionHistory starts empty", () => {
    const store = createInMemoryRuntimeStore(initialEvents);

    expect(store.getActionHistory()).toEqual([]);
  });

  it("setActionHistory stores actions", () => {
    const store = createInMemoryRuntimeStore(initialEvents);

    store.setActionHistory(sampleActions);

    expect(store.getActionHistory()).toEqual(sampleActions);
  });

  it("clearActionHistory empties actions", () => {
    const store = createInMemoryRuntimeStore(initialEvents);
    store.setActionHistory(sampleActions);

    store.clearActionHistory();

    expect(store.getActionHistory()).toEqual([]);
  });
});
