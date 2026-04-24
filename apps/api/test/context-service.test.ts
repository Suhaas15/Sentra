import { beforeEach, describe, expect, it } from "vitest";
import { buildCurrentAgentContext } from "../src/context-service";
import {
  executeCurrentRecommendedAction,
  resetRuntime,
  triggerIncidentScenario
} from "../src/runtime-service";

describe("buildCurrentAgentContext", () => {
  beforeEach(() => {
    resetRuntime();
  });

  it("returns healthy context after reset", async () => {
    const context = await buildCurrentAgentContext();

    expect(context.activeIncident).toBeNull();
    expect(context.currentInvestigation).toBeNull();
    expect(context.recentActions).toHaveLength(0);
    expect(context.contextSummary).toBe(
      "System is healthy with no active incident."
    );
  });

  it("returns incident context after trigger", async () => {
    triggerIncidentScenario();
    const context = await buildCurrentAgentContext();

    expect(context.activeIncident).not.toBeNull();
    expect(context.currentInvestigation).not.toBeNull();
    expect(context.recentEvents.some((event) => event.severity === "error")).toBe(
      true
    );
    expect(context.agentInstruction).toContain("prior remediation history");
  });

  it("includes executed actions in context", async () => {
    triggerIncidentScenario();
    await executeCurrentRecommendedAction();
    const context = await buildCurrentAgentContext();

    expect(context.recentActions.length).toBeGreaterThan(0);
    expect(context.recentActions[0]?.actionType).toBe("restart_service");
  });
});
