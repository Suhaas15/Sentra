import { afterEach, describe, expect, it } from "vitest";
import { queryNexlaEvents } from "../src/adapters/nexla-event-ingestion";

const originalEnv = {
  NEXLA_API_KEY: process.env.NEXLA_API_KEY,
  NEXLA_NEXSET_ID: process.env.NEXLA_NEXSET_ID
};

afterEach(() => {
  process.env.NEXLA_API_KEY = originalEnv.NEXLA_API_KEY;
  process.env.NEXLA_NEXSET_ID = originalEnv.NEXLA_NEXSET_ID;
});

describe("queryNexlaEvents", () => {
  it("returns empty array when required env vars are missing", async () => {
    process.env.NEXLA_API_KEY = "";
    process.env.NEXLA_NEXSET_ID = "";

    const events = await queryNexlaEvents();
    expect(events).toEqual([]);
  });
});
