import type {
  ActionExecutionResult,
  InvestigationResult
} from "@sentra/shared";
import { executeTinyFishRemediationVerification } from "./adapters/tinyfish-web-action";
import { providerConfig } from "./provider-config";
import { getRuntimeStore } from "./runtime-store";

function getResultMessage(
  actionType: InvestigationResult["recommendedAction"]
): string {
  if (actionType === "restart_service") {
    return "Service restart completed successfully.";
  }

  if (actionType === "clear_cache") {
    return "Cache cleared successfully.";
  }

  if (actionType === "rollback_deploy") {
    return "Rollback completed successfully.";
  }

  return "On-call engineer notified.";
}

export async function executeRecommendedAction(
  investigation: InvestigationResult | null
): Promise<ActionExecutionResult | null> {
  if (!investigation) {
    return null;
  }

  const startedAt = new Date().toISOString();
  const baseMessage = getResultMessage(investigation.recommendedAction);
  let result: ActionExecutionResult = {
    actionType: investigation.recommendedAction,
    status: "success",
    startedAt,
    completedAt: startedAt,
    resultMessage: baseMessage
  };

  if (providerConfig.webActionProvider === "tinyfish") {
    try {
      const verification = await executeTinyFishRemediationVerification();
      result = {
        ...result,
        resultMessage: `${baseMessage} TinyFish verification: ${verification.summary}`
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result = {
        ...result,
        status: "failed",
        resultMessage: `Service restart attempted, but TinyFish verification failed: ${message}`
      };
    }
  }

  const runtimeStore = getRuntimeStore();
  const actionHistory = runtimeStore.getActionHistory();
  runtimeStore.setActionHistory([...actionHistory, result]);
  return result;
}

export function getActionHistory(): ActionExecutionResult[] {
  return getRuntimeStore().getActionHistory();
}

export function clearActionHistory(): void {
  getRuntimeStore().clearActionHistory();
}
