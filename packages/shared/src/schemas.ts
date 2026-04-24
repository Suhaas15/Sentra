import { z } from "zod";

const RawEventSeveritySchema = z.enum(["info", "warning", "error"]);

export const RawEventSchema = z.object({
  id: z.string(),
  source: z.string(),
  message: z.string(),
  severity: RawEventSeveritySchema,
  timestamp: z.string()
});

const EventTypeSchema = z.enum(["log", "metric", "alert"]);

export const NormalizedEventSchema = RawEventSchema.extend({
  service: z.string(),
  eventType: EventTypeSchema,
  metadata: z.record(z.string(), z.unknown()).default({})
});

const IncidentStatusSchema = z.enum([
  "active",
  "investigating",
  "acting",
  "recovering",
  "resolved"
]);

const IncidentSeveritySchema = z.enum([
  "low",
  "medium",
  "high",
  "critical"
]);

export const IncidentSchema = z.object({
  incidentId: z.string(),
  title: z.string(),
  status: IncidentStatusSchema,
  severity: IncidentSeveritySchema,
  detectedAt: z.string()
});

const RecommendedActionSchema = z.enum([
  "restart_service",
  "clear_cache",
  "rollback_deploy",
  "notify_human"
]);

export const InvestigationResultSchema = z.object({
  summary: z.string(),
  rootCause: z.string(),
  confidence: z.number(),
  recommendedAction: RecommendedActionSchema
});

const ActionExecutionStatusSchema = z.enum([
  "pending",
  "running",
  "success",
  "failed"
]);

export const ActionExecutionResultSchema = z.object({
  actionType: RecommendedActionSchema,
  status: ActionExecutionStatusSchema,
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  resultMessage: z.string()
});

export type RawEvent = z.infer<typeof RawEventSchema>;
export type NormalizedEvent = z.infer<typeof NormalizedEventSchema>;
export type Incident = z.infer<typeof IncidentSchema>;
export type InvestigationResult = z.infer<typeof InvestigationResultSchema>;
export type ActionExecutionResult = z.infer<typeof ActionExecutionResultSchema>;
