import { beforeEach, describe, expect, it } from "vitest";
import { getEvents, resetSimulator, triggerIncident } from "../src/simulator";

describe("simulator service", () => {
  beforeEach(() => {
    resetSimulator();
  });

  it("starts with the expected baseline events", () => {
    const events = getEvents();

    expect(events).toHaveLength(3);
    expect(events.map((event) => event.id)).toEqual([
      "evt-baseline-001",
      "evt-baseline-002",
      "evt-baseline-003"
    ]);
  });

  it("adds the expected incident events when triggered", () => {
    const events = triggerIncident();

    expect(events).toHaveLength(6);
    expect(events.slice(-3).map((event) => event.id)).toEqual([
      "evt-incident-001",
      "evt-incident-002",
      "evt-incident-003"
    ]);
  });

  it("resets back to the original baseline state", () => {
    triggerIncident();
    const events = resetSimulator();

    expect(events).toHaveLength(3);
    expect(events.map((event) => event.id)).toEqual([
      "evt-baseline-001",
      "evt-baseline-002",
      "evt-baseline-003"
    ]);
  });
});
