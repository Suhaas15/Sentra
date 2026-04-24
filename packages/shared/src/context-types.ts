import type {
  ActionExecutionResult,
  Incident,
  InvestigationResult,
  NormalizedEvent
} from "./schemas";

export type AgentContextPacket = {
  recentEvents: NormalizedEvent[];
  activeIncident: Incident | null;
  currentInvestigation: InvestigationResult | null;
  recentActions: ActionExecutionResult[];
  contextSummary: string;
  agentInstruction: string;
};
