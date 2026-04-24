import { buildCurrentAgentContext } from "./context-service";
import { providerConfig } from "./provider-config";
import {
  getCurrentActionHistory,
  getCurrentEvents,
  getCurrentIncident,
  getCurrentInvestigation
} from "./runtime-service";

export async function buildCitedMarkdownReport(): Promise<string> {
  const context = await buildCurrentAgentContext();
  const incident = await getCurrentIncident();
  const investigation = await getCurrentInvestigation();
  const actions = getCurrentActionHistory();
  const recentEvents = [...(await getCurrentEvents())]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 5);

  const lines: string[] = [];

  lines.push("# Sentra Agent Run");
  lines.push("");
  lines.push("## Summary");
  lines.push(context.contextSummary);
  lines.push("");
  lines.push("## Sources");
  lines.push("- Redis operational memory: `sentra:events`");
  lines.push("- Redis remediation history: `sentra:actions`");
  if (providerConfig.eventIngestionProvider === "nexla") {
    lines.push("- Nexla ingestion pipeline");
  }
  lines.push("- Nexla Flow ID: `600625`");
  lines.push("- Nexla Source ID: `120385`");
  if (process.env.NEXLA_NEXSET_ID) {
    lines.push(`- Nexla Nexset ID: \`${process.env.NEXLA_NEXSET_ID}\``);
  }
  lines.push("- Nexla query endpoint: `/nexla/query/latest`");
  lines.push("- Runtime context endpoint: `/context/current`");
  lines.push("- Runtime endpoint: `/events`");
  if (process.env.TINYFISH_VERIFY_URL) {
    lines.push(
      `- TinyFish verification target: \`${process.env.TINYFISH_VERIFY_URL}\``
    );
  }
  lines.push("");
  lines.push("## Current Incident");
  if (incident) {
    lines.push(`- title: ${incident.title}`);
    lines.push(`- severity: ${incident.severity}`);
    lines.push(`- status: ${incident.status}`);
    lines.push(`- detectedAt: ${incident.detectedAt}`);
  } else {
    lines.push("No active incident.");
  }
  lines.push("");
  lines.push("## Investigation");
  if (investigation) {
    lines.push(`- summary: ${investigation.summary}`);
    lines.push(`- root cause: ${investigation.rootCause}`);
    lines.push(`- confidence: ${Math.round(investigation.confidence * 100)}%`);
    lines.push(`- recommended action: ${investigation.recommendedAction}`);
  } else {
    lines.push("No investigation yet.");
  }
  lines.push("");
  lines.push("## Actions Taken");
  if (actions.length === 0) {
    lines.push("No actions executed yet.");
  } else {
    for (const action of actions) {
      lines.push(
        `- ${action.startedAt} | ${action.actionType} | ${action.status} | ${action.resultMessage}`
      );
    }
  }
  lines.push("");
  lines.push("## Recent Events");
  if (recentEvents.length === 0) {
    lines.push("No recent events.");
  } else {
    for (const event of recentEvents) {
      lines.push(
        `- ${event.timestamp} | ${event.severity} | ${event.service} | ${event.message}`
      );
    }
  }
  lines.push("");
  lines.push("## Agent Instruction");
  lines.push(context.agentInstruction);

  return lines.join("\n");
}
