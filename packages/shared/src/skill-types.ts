import type {
  ActionExecutionResult,
  Incident,
  InvestigationResult,
  NormalizedEvent
} from "./schemas";

export type AnalyzeAndRemediateIncidentInput = {
  events: NormalizedEvent[];
  executeAction?: boolean;
};

export type AnalyzeAndRemediateIncidentOutput = {
  incident: Incident | null;
  investigation: InvestigationResult | null;
  action: ActionExecutionResult | null;
};
