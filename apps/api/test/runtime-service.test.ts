import { beforeEach, describe, expect, it } from "vitest";
import {
  executeCurrentRecommendedAction,
  getCurrentActionHistory,
  getCurrentIncident,
  getCurrentInvestigation,
  getCurrentEvents,
  resetRuntime
} from "../src/runtime-service";
import { triggerIncident } from "../src/simulator";

describe("runtime service", () => {
  beforeEach(() => {
    resetRuntime();
  });

  it("resetRuntime returns baseline state and clears action history", async () => {
    triggerIncident();
    await executeCurrentRecommendedAction();

    const resetResult = resetRuntime();

    expect(resetResult.totalEvents).toBe(3);
    expect(await getCurrentEvents()).toHaveLength(3);
    expect(getCurrentActionHistory()).toHaveLength(0);
  });

  it("getCurrentIncident returns null after reset", async () => {
    const incident = await getCurrentIncident();

    expect(incident).toBeNull();
  });

  it("after triggerIncident, getCurrentIncident returns incident", async () => {
    triggerIncident();
    const incident = await getCurrentIncident();

    expect(incident).not.toBeNull();
    expect(incident?.incidentId).toBe("inc-sentra-api-latency");
  });

  it("getCurrentInvestigation returns null after reset", async () => {
    const investigation = await getCurrentInvestigation();

    expect(investigation).toBeNull();
  });

  it("after triggerIncident, getCurrentInvestigation returns deterministic investigation", async () => {
    triggerIncident();
    const investigation = await getCurrentInvestigation();

    expect(investigation).toEqual({
      summary:
        "Sentra detected elevated latency and timeout errors for the API service.",
      rootCause:
        "The most likely cause is API request saturation causing intermittent timeout responses.",
      confidence: 0.91,
      recommendedAction: "restart_service"
    });
  });

  it("executeCurrentRecommendedAction returns null when no incident exists", async () => {
    const action = await executeCurrentRecommendedAction();

    expect(action).toBeNull();
  });

  it("after triggerIncident, executeCurrentRecommendedAction returns success action", async () => {
    triggerIncident();
    const action = await executeCurrentRecommendedAction();

    expect(action).not.toBeNull();
    expect(action?.status).toBe("success");
  });

  it("getCurrentActionHistory reflects executed actions", async () => {
    triggerIncident();
    await executeCurrentRecommendedAction();
    const actions = getCurrentActionHistory();

    expect(actions).toHaveLength(1);
    expect(actions[0]?.actionType).toBe("restart_service");
  });
});
