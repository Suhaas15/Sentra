import type { AgentContextPacket } from "@sentra/shared";
import {
  getCurrentActionHistory,
  getCurrentEvents,
  getCurrentIncident,
  getCurrentInvestigation
} from "./runtime-service";

const AGENT_INSTRUCTION =
  "Use recent system events, detected incident state, investigation output, and prior remediation history to choose the safest next operational action.";

export async function buildCurrentAgentContext(): Promise<AgentContextPacket> {
  const activeIncident = await getCurrentIncident();
  const currentInvestigation = await getCurrentInvestigation();

  const recentEvents = [...(await getCurrentEvents())]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 10);

  const recentActions = [...getCurrentActionHistory()]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 5);

  const contextSummary = activeIncident
    ? "Sentra is investigating a high severity incident affecting sentra-api."
    : "System is healthy with no active incident.";

  return {
    recentEvents,
    activeIncident,
    currentInvestigation,
    recentActions,
    contextSummary,
    agentInstruction: AGENT_INSTRUCTION
  };
}
