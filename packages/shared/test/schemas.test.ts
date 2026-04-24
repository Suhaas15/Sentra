import { describe, expect, it } from "vitest";
import {
  ActionExecutionResultSchema,
  IncidentSchema,
  InvestigationResultSchema,
  NormalizedEventSchema,
  RawEventSchema
} from "../src/schemas";

describe("RawEventSchema", () => {
  it("passes with a valid payload", () => {
    const result = RawEventSchema.safeParse({
      id: "evt-1",
      source: "app",
      message: "hello",
      severity: "info",
      timestamp: "2026-04-23T00:00:00Z"
    });

    expect(result.success).toBe(true);
  });

  it("fails with an invalid severity", () => {
    const result = RawEventSchema.safeParse({
      id: "evt-1",
      source: "app",
      message: "hello",
      severity: "fatal",
      timestamp: "2026-04-23T00:00:00Z"
    });

    expect(result.success).toBe(false);
  });
});

describe("NormalizedEventSchema", () => {
  it("passes with a valid payload", () => {
    const result = NormalizedEventSchema.safeParse({
      id: "evt-2",
      source: "collector",
      message: "cpu spike",
      severity: "warning",
      timestamp: "2026-04-23T00:00:00Z",
      service: "sentra-api",
      eventType: "alert"
    });

    expect(result.success).toBe(true);
  });

  it("fails with an invalid eventType", () => {
    const result = NormalizedEventSchema.safeParse({
      id: "evt-2",
      source: "collector",
      message: "cpu spike",
      severity: "warning",
      timestamp: "2026-04-23T00:00:00Z",
      service: "sentra-api",
      eventType: "trace"
    });

    expect(result.success).toBe(false);
  });
});

describe("IncidentSchema", () => {
  it("passes with a valid payload", () => {
    const result = IncidentSchema.safeParse({
      incidentId: "inc-1",
      title: "API latency increase",
      status: "investigating",
      severity: "high",
      detectedAt: "2026-04-23T00:00:00Z"
    });

    expect(result.success).toBe(true);
  });

  it("fails with an invalid status", () => {
    const result = IncidentSchema.safeParse({
      incidentId: "inc-1",
      title: "API latency increase",
      status: "open",
      severity: "high",
      detectedAt: "2026-04-23T00:00:00Z"
    });

    expect(result.success).toBe(false);
  });
});

describe("InvestigationResultSchema", () => {
  it("passes with a valid payload", () => {
    const result = InvestigationResultSchema.safeParse({
      summary: "High cache miss rate",
      rootCause: "Redis node restart",
      confidence: 0.9,
      recommendedAction: "clear_cache"
    });

    expect(result.success).toBe(true);
  });

  it("fails with an invalid recommendedAction", () => {
    const result = InvestigationResultSchema.safeParse({
      summary: "High cache miss rate",
      rootCause: "Redis node restart",
      confidence: 0.9,
      recommendedAction: "scale_out"
    });

    expect(result.success).toBe(false);
  });
});

describe("ActionExecutionResultSchema", () => {
  it("passes with a valid payload", () => {
    const result = ActionExecutionResultSchema.safeParse({
      actionType: "restart_service",
      status: "success",
      startedAt: "2026-04-23T00:00:00Z",
      completedAt: "2026-04-23T00:01:00Z",
      resultMessage: "Service restarted"
    });

    expect(result.success).toBe(true);
  });

  it("fails with an invalid status", () => {
    const result = ActionExecutionResultSchema.safeParse({
      actionType: "restart_service",
      status: "done",
      startedAt: "2026-04-23T00:00:00Z",
      completedAt: "2026-04-23T00:01:00Z",
      resultMessage: "Service restarted"
    });

    expect(result.success).toBe(false);
  });
});
