import type {
  ActionExecutionResult,
  Incident,
  InvestigationResult,
  NormalizedEvent
} from "./schemas";

export type HealthResponse = {
  status: string;
  service: string;
};

export type EventsResponse = {
  events: NormalizedEvent[];
};

export type CurrentIncidentResponse = {
  incident: Incident | null;
};

export type CurrentInvestigationResponse = {
  investigation: InvestigationResult | null;
};

export type ActionExecuteResponse = {
  action: ActionExecutionResult | null;
};

export type ActionHistoryResponse = {
  actions: ActionExecutionResult[];
};

export type OkResponse = {
  ok: true;
};

export type SponsorsStatusResponse = {
  sponsors: {
    redis: {
      enabled: boolean;
      role: "Operational memory and context engineering";
      keys: ["sentra:events", "sentra:actions"];
    };
    tinyfish: {
      enabled: boolean;
      role: "Open-web remediation verification";
      verificationTarget: string | null;
    };
    nexla: {
      enabled: boolean;
      role: "Real-time event ingestion pipeline";
      flowId: "600625";
      sourceId: "120385";
      nexsetId: string | null;
      queryBackEnabled: boolean;
    };
    citedMd: {
      enabled: true;
      role: "Published agent output and citations";
      path: "/cited.md";
    };
  };
};
