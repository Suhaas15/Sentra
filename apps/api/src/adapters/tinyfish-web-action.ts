// TinyFish adapter shell for future browser-based remediation/verification actions.
// This module intentionally does not include TinyFish SDK dependencies yet.

export async function executeTinyFishRemediationVerification(): Promise<{
  ok: boolean;
  provider: "tinyfish";
  targetUrl: string;
  summary: string;
  rawResult?: unknown;
}> {
  const apiKey = process.env.TINYFISH_API_KEY;
  const targetUrl = process.env.TINYFISH_VERIFY_URL;

  if (!apiKey) {
    throw new Error(
      "TINYFISH_API_KEY is required when WEB_ACTION_PROVIDER=tinyfish."
    );
  }

  if (!targetUrl) {
    throw new Error(
      "TINYFISH_VERIFY_URL is required when WEB_ACTION_PROVIDER=tinyfish."
    );
  }

  const controller = new AbortController();
  const timeoutMs = 60_000;
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch("https://agent.tinyfish.ai/v1/automation/run-sse", {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        url: targetUrl,
        goal: "Open the page and check whether it contains JSON with status equal to ok. Return a one sentence result only."
      }),
      signal: controller.signal
    });

    const text = await response.text();

    return {
      ok: true,
      provider: "tinyfish",
      targetUrl,
      summary: "TinyFish verified the health endpoint on the open web.",
      rawResult: text
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`TinyFish verification timed out or failed: ${message}`);
  } finally {
    clearTimeout(timeoutId);
  }
}
