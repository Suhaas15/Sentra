import { beforeEach, describe, expect, it } from "vitest";
import { buildCitedMarkdownReport } from "../src/cited-report-service";
import {
  executeCurrentRecommendedAction,
  resetRuntime,
  triggerIncidentScenario
} from "../src/runtime-service";

describe("buildCitedMarkdownReport", () => {
  beforeEach(() => {
    resetRuntime();
  });

  it("includes healthy baseline sections after reset", async () => {
    const report = await buildCitedMarkdownReport();

    expect(report).toContain("# Sentra Agent Run");
    expect(report).toContain("System is healthy with no active incident.");
    expect(report).toContain("No active incident.");
    expect(report).toContain("No actions executed yet.");
  });

  it("includes incident investigation details after trigger", async () => {
    triggerIncidentScenario();
    const report = await buildCitedMarkdownReport();

    expect(report).toContain("Sentra API latency incident");
    expect(report).toContain("root cause:");
    expect(report).toContain("recommended action:");
  });

  it("includes executed action and source keys after action execution", async () => {
    triggerIncidentScenario();
    await executeCurrentRecommendedAction();
    const report = await buildCitedMarkdownReport();

    expect(report).toContain("Service restart completed successfully.");
    expect(report).toContain("sentra:events");
    expect(report).toContain("sentra:actions");
  });
});
