import type {
  AnalyzeAndRemediateIncidentInput,
  AnalyzeAndRemediateIncidentOutput
} from "@sentra/shared";
import { executeRecommendedAction } from "../action-execution-service";
import { detectCurrentIncident } from "../incident-detector";
import { investigateIncident } from "../investigation-service";

export async function analyzeAndRemediateIncident(
  input: AnalyzeAndRemediateIncidentInput
): Promise<AnalyzeAndRemediateIncidentOutput> {
  const incident = detectCurrentIncident(input.events);
  const investigation = investigateIncident(incident, input.events);
  const action =
    input.executeAction === true
      ? await executeRecommendedAction(investigation)
      : null;

  return {
    incident,
    investigation,
    action
  };
}
