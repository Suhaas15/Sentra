import type { InvestigationResult } from "@sentra/shared";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearActionHistory,
  executeRecommendedAction,
  getActionHistory
} from "../src/action-execution-service";

const sampleInvestigation: InvestigationResult = {
  summary:
    "Sentra detected elevated latency and timeout errors for the API service.",
  rootCause:
    "The most likely cause is API request saturation causing intermittent timeout responses.",
  confidence: 0.91,
  recommendedAction: "restart_service"
};

describe("action execution service", () => {
  beforeEach(() => {
    clearActionHistory();
  });

  it("executeRecommendedAction returns null when investigation is null", async () => {
    const result = await executeRecommendedAction(null);

    expect(result).toBeNull();
  });

  it("executeRecommendedAction returns ActionExecutionResult when investigation exists", async () => {
    const result = await executeRecommendedAction(sampleInvestigation);

    expect(result).not.toBeNull();
  });

  it("returned action has expected actionType, success status, and completedAt", async () => {
    const result = await executeRecommendedAction(sampleInvestigation);

    expect(result?.actionType).toBe("restart_service");
    expect(result?.status).toBe("success");
    expect(result?.completedAt).not.toBeNull();
  });

  it("history stores executed actions", async () => {
    await executeRecommendedAction(sampleInvestigation);
    const history = getActionHistory();

    expect(history).toHaveLength(1);
    expect(history[0]?.actionType).toBe("restart_service");
  });

  it("clearActionHistory empties history", async () => {
    await executeRecommendedAction(sampleInvestigation);
    clearActionHistory();

    expect(getActionHistory()).toHaveLength(0);
  });
});
