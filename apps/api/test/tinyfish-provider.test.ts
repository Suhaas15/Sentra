import type { InvestigationResult } from "@sentra/shared";
import { afterEach, describe, expect, it, vi } from "vitest";

const sampleInvestigation: InvestigationResult = {
  summary:
    "Sentra detected elevated latency and timeout errors for the API service.",
  rootCause:
    "The most likely cause is API request saturation causing intermittent timeout responses.",
  confidence: 0.91,
  recommendedAction: "restart_service"
};

const originalEnv = {
  WEB_ACTION_PROVIDER: process.env.WEB_ACTION_PROVIDER,
  TINYFISH_API_KEY: process.env.TINYFISH_API_KEY,
  TINYFISH_VERIFY_URL: process.env.TINYFISH_VERIFY_URL
};

async function loadActionService() {
  vi.resetModules();
  return await import("../src/action-execution-service");
}

afterEach(() => {
  process.env.WEB_ACTION_PROVIDER = originalEnv.WEB_ACTION_PROVIDER;
  process.env.TINYFISH_API_KEY = originalEnv.TINYFISH_API_KEY;
  process.env.TINYFISH_VERIFY_URL = originalEnv.TINYFISH_VERIFY_URL;
  vi.unstubAllGlobals();
});

describe.sequential("TinyFish provider behavior", () => {
  it("default/mock mode returns success with original result message", async () => {
    process.env.WEB_ACTION_PROVIDER = "";
    process.env.TINYFISH_API_KEY = "";
    process.env.TINYFISH_VERIFY_URL = "";

    const { clearActionHistory, executeRecommendedAction } =
      await loadActionService();
    clearActionHistory();

    const action = await executeRecommendedAction(sampleInvestigation);

    expect(action?.status).toBe("success");
    expect(action?.resultMessage).toBe("Service restart completed successfully.");
  });

  it("tinyfish mode without API key returns failed action with verification error", async () => {
    process.env.WEB_ACTION_PROVIDER = "tinyfish";
    process.env.TINYFISH_API_KEY = "";
    process.env.TINYFISH_VERIFY_URL = "https://status.example.com/health";

    const { clearActionHistory, executeRecommendedAction } =
      await loadActionService();
    clearActionHistory();

    const action = await executeRecommendedAction(sampleInvestigation);

    expect(action?.status).toBe("failed");
    expect(action?.resultMessage).toContain("TinyFish verification failed");
  });

  it("tinyfish mode with env vars returns success and verification summary", async () => {
    process.env.WEB_ACTION_PROVIDER = "tinyfish";
    process.env.TINYFISH_API_KEY = "test-key";
    process.env.TINYFISH_VERIFY_URL = "https://status.example.com/health";

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return {
          text: async () => "ok"
        } as Response;
      })
    );

    const { clearActionHistory, executeRecommendedAction } =
      await loadActionService();
    clearActionHistory();

    const action = await executeRecommendedAction(sampleInvestigation);

    expect(action?.status).toBe("success");
    expect(action?.resultMessage).toContain("TinyFish verification:");
    expect(action?.resultMessage).toContain(
      "TinyFish verified the health endpoint on the open web."
    );
  });
});
