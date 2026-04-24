"use client";

import { APP_NAME, normalizedEventFixture } from "@sentra/shared";
import type {
  ActionExecuteResponse,
  ActionExecutionResult,
  AgentContextPacket,
  ActionHistoryResponse,
  CurrentIncidentResponse,
  CurrentInvestigationResponse,
  EventsResponse,
  HealthResponse,
  Incident,
  InvestigationResult,
  NormalizedEvent,
  OkResponse,
  SponsorsStatusResponse
} from "@sentra/shared";
import { useEffect, useState, type CSSProperties } from "react";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

const C = {
  bg: "#05080f",
  surface: "rgba(12, 18, 32, 0.88)",
  surfaceHi: "rgba(22, 32, 52, 0.95)",
  border: "rgba(34, 211, 238, 0.14)",
  borderHi: "rgba(34, 211, 238, 0.35)",
  text: "#e8edf5",
  muted: "#8b9cb3",
  dim: "#5c6d84",
  cyan: "#22d3ee",
  green: "#34d399",
  red: "#f87171",
  amber: "#fbbf24",
  orange: "#fb923c",
  violet: "#a78bfa"
};

const cardBase = {
  background: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: 12,
  padding: 18
} as const;

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<NormalizedEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [currentIncident, setCurrentIncident] = useState<Incident | null>(null);
  const [currentInvestigation, setCurrentInvestigation] =
    useState<InvestigationResult | null>(null);
  const [currentContext, setCurrentContext] = useState<AgentContextPacket | null>(
    null
  );
  const [sponsorStatus, setSponsorStatus] =
    useState<SponsorsStatusResponse["sponsors"] | null>(null);
  const [actionHistory, setActionHistory] = useState<ActionExecutionResult[]>([]);
  const [simulatorLoading, setSimulatorLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const hasErrorEvents = events.some((event) => event.severity === "error");
  const systemStatus = hasErrorEvents ? "Degraded" : "Healthy";
  const apiConnectivityStatus =
    !loading && !error && health ? "Connected" : "Disconnected";
  const sortedActionHistory = [...actionHistory].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt)
  );
  const sortedEvents = [...events].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  const displayedEvents = sortedEvents.slice(0, 10);
  const lastUpdatedTimestamp =
    sortedEvents.length > 0 ? sortedEvents[0]?.timestamp : null;
  const canExecuteRecommendedAction =
    currentInvestigation !== null && !actionLoading && !simulatorLoading;

  function getBadgeStyle(
    tone: "gray" | "green" | "yellow" | "red" | "orange" | "blue"
  ) {
    const dark: Record<
      typeof tone,
      { color: string; background: string; boxShadow?: string }
    > = {
      green: { color: "#022c22", background: C.green, boxShadow: `0 0 12px ${C.green}55` },
      red: { color: "#450a0a", background: C.red, boxShadow: `0 0 12px ${C.red}55` },
      yellow: { color: "#422006", background: C.amber },
      orange: { color: "#431407", background: C.orange },
      blue: { color: "#1e1b4b", background: C.cyan },
      gray: { color: C.muted, background: "rgba(148, 163, 184, 0.15)" }
    };
    return dark[tone];
  }

  function renderBadge(
    label: string,
    tone: "gray" | "green" | "yellow" | "red" | "orange" | "blue"
  ) {
    const s = getBadgeStyle(tone);
    return (
      <span
        style={{
          ...s,
          borderRadius: 999,
          fontSize: 11,
          fontWeight: 700,
          padding: "3px 10px",
          textTransform: "uppercase" as const,
          letterSpacing: "0.04em"
        }}
      >
        {label}
      </span>
    );
  }

  function getActionTypeLabel(actionType: ActionExecutionResult["actionType"]) {
    if (actionType === "restart_service") {
      return "Restart Service";
    }
    if (actionType === "clear_cache") {
      return "Clear Cache";
    }
    if (actionType === "rollback_deploy") {
      return "Rollback Deploy";
    }
    return "Notify Human";
  }

  async function fetchJson<T>(path: string): Promise<T> {
    const response = await fetch(`${apiBaseUrl}${path}`);

    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }

    return (await response.json()) as T;
  }

  async function postJson<T>(path: string): Promise<T> {
    const response = await fetch(`${apiBaseUrl}${path}`, { method: "POST" });

    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }

    return (await response.json()) as T;
  }

  function termColor(sev: NormalizedEvent["severity"]) {
    if (sev === "error") {
      return C.red;
    }
    if (sev === "warning") {
      return C.amber;
    }
    return C.cyan;
  }

  async function refreshEvents() {
    setEventsLoading(true);
    setEventsError(null);

    try {
      const data = await fetchJson<EventsResponse>("/events");
      setEvents(data.events);
    } catch {
      setEvents([]);
      setEventsError("Could not load simulated events.");
    } finally {
      setEventsLoading(false);
    }
  }

  async function refreshCurrentIncident() {
    try {
      const data = await fetchJson<CurrentIncidentResponse>("/incident/current");
      setCurrentIncident(data.incident);
    } catch {
      setCurrentIncident(null);
    }
  }

  async function refreshCurrentInvestigation() {
    try {
      const data = await fetchJson<CurrentInvestigationResponse>(
        "/investigation/current"
      );
      setCurrentInvestigation(data.investigation);
    } catch {
      setCurrentInvestigation(null);
    }
  }

  async function refreshActionHistory() {
    try {
      const data = await fetchJson<ActionHistoryResponse>("/actions/history");
      setActionHistory(data.actions);
    } catch {
      setActionHistory([]);
    }
  }

  async function refreshCurrentContext() {
    try {
      const data = await fetchJson<{ context: AgentContextPacket }>(
        "/context/current"
      );
      setCurrentContext(data.context);
    } catch {
      setCurrentContext(null);
    }
  }

  async function refreshSponsorStatus() {
    try {
      const data = await fetchJson<SponsorsStatusResponse>("/sponsors/status");
      setSponsorStatus(data.sponsors);
    } catch {
      setSponsorStatus(null);
    }
  }

  async function refreshRuntimeData() {
    await refreshEvents();
    await refreshCurrentIncident();
    await refreshCurrentInvestigation();
    await refreshActionHistory();
    await refreshCurrentContext();
    await refreshSponsorStatus();
  }

  async function runSimulatorAction(path: string) {
    setSimulatorLoading(true);

    try {
      await postJson<OkResponse>(path);
      await refreshRuntimeData();
    } catch {
      setEventsError("Could not update simulator.");
    } finally {
      setSimulatorLoading(false);
    }
  }

  async function executeAction() {
    setActionLoading(true);

    try {
      await postJson<ActionExecuteResponse>("/actions/execute");
    } catch {
      setEventsError("Could not execute recommended action.");
    } finally {
      await refreshRuntimeData();
      setActionLoading(false);
    }
  }

  useEffect(() => {
    async function loadHealth() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchJson<HealthResponse>("/health");
        setHealth(data);
      } catch {
        setHealth(null);
        setError("Could not reach the API.");
      } finally {
        setLoading(false);
      }
    }

    loadHealth();
  }, []);

  useEffect(() => {
    refreshRuntimeData();
  }, []);

  const headerStatusTone =
    !loading && !error && health
      ? systemStatus === "Healthy"
        ? "green"
        : "red"
      : "red";
  const headerStatusLabel =
    loading
      ? "Syncing"
      : error
        ? "API Offline"
        : systemStatus === "Healthy"
          ? "Operational"
          : "Degraded";

  const btnBase = {
    fontFamily: "inherit",
    fontWeight: 600,
    fontSize: 13,
    padding: "10px 16px",
    borderRadius: 8,
    cursor: "pointer" as const,
    border: `1px solid ${C.borderHi}`
  };

  return (
    <main
      style={{
        background: `linear-gradient(180deg, ${C.bg} 0%, #0a1020 50%, #05080f 100%)`,
        minHeight: "100vh",
        padding: "24px 20px 40px",
        color: C.text
      }}
    >
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap");
        .sentra-root { font-family: Inter, system-ui, sans-serif; }
        .sentra-mono { font-family: "IBM Plex Mono", ui-monospace, monospace; }
        .sentra-pulse {
          animation: sentra-pulse 2.2s ease-in-out infinite;
        }
        @keyframes sentra-pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.35); }
          50% { opacity: 0.95; box-shadow: 0 0 20px 2px rgba(34, 211, 238, 0.2); }
        }
      `}</style>

      <div className="sentra-root" style={{ maxWidth: 1280, margin: "0 auto" }}>
        {/* Header */}
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 20,
            marginBottom: 22,
            paddingBottom: 22,
            borderBottom: `1px solid ${C.border}`
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: C.cyan
              }}
            >
              {APP_NAME} · command center
            </p>
            <h1
              style={{
                margin: "6px 0 0 0",
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: "-0.02em"
              }}
            >
              Sentra
            </h1>
            <p style={{ margin: "6px 0 0 0", color: C.muted, fontSize: 15, maxWidth: 520 }}>
              Autonomous AI incident response agent
            </p>
          </div>
          <div style={{ textAlign: "right" as const }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <span
                className="sentra-pulse"
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background:
                    headerStatusTone === "green" ? C.green : C.red,
                  boxShadow: `0 0 10px ${
                    headerStatusTone === "green" ? C.green : C.red
                  }`
                }}
              />
              {renderBadge(headerStatusLabel, headerStatusTone)}
            </div>
            <p style={{ margin: "10px 0 0 0", fontSize: 12, color: C.dim }} className="sentra-mono">
              {loading
                ? "—"
                : error
                  ? error
                  : health
                    ? `${health.service} · ${health.status}`
                    : "—"}
            </p>
          </div>
        </header>

        {/* Agent Pipeline */}
        <section style={{ marginBottom: 20 }}>
          <h2
            style={{
              margin: "0 0 12px 0",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: C.muted
            }}
          >
            Agent pipeline
          </h2>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "stretch",
              gap: 8
            }}
          >
            {(
              [
                {
                  label: "1 · Nexla signals",
                  sub: sponsorStatus?.nexla.enabled
                    ? "Ingestion on"
                    : "Simulator / standby",
                  tone: sponsorStatus?.nexla.enabled ? "green" : "gray"
                },
                {
                  label: "2 · Redis context",
                  sub: sponsorStatus?.redis.enabled
                    ? "Keys live"
                    : "In-memory",
                  tone: sponsorStatus?.redis.enabled ? "green" : "gray"
                },
                {
                  label: "3 · Incident",
                  sub: currentIncident ? "Detected" : "Clear",
                  tone: currentIncident ? "orange" : "green"
                },
                {
                  label: "4 · Investigation",
                  sub: !currentIncident
                    ? "Idle"
                    : currentInvestigation
                      ? "Complete"
                      : "Pending",
                  tone: currentInvestigation
                    ? "green"
                    : currentIncident
                      ? "yellow"
                      : "gray"
                },
                {
                  label: "5 · TinyFish",
                  sub: sponsorStatus?.tinyfish.enabled
                    ? "Web verify on"
                    : "Mock / ready",
                  tone: sponsorStatus?.tinyfish.enabled ? "green" : "gray"
                },
                {
                  label: "6 · Report",
                  sub: "cited.md",
                  tone: "green"
                }
              ] satisfies Array<{
                label: string;
                sub: string;
                tone: "gray" | "green" | "yellow" | "red" | "orange" | "blue";
              }>
            ).map((step) => (
              <div
                key={step.label}
                style={{
                  flex: "1 1 150px",
                  minWidth: 140,
                  ...cardBase,
                  padding: 12,
                  border: `1px solid ${C.border}`,
                  boxShadow: "inset 0 1px 0 rgba(34, 211, 238, 0.06)"
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 11,
                    fontWeight: 700,
                    color: C.cyan,
                    letterSpacing: "0.04em"
                  }}
                >
                  {step.label}
                </p>
                <p style={{ margin: "6px 0 0 0", fontSize: 12, color: C.muted }}>{step.sub}</p>
                <div style={{ marginTop: 8 }} role="status" aria-label={`stage status ${step.tone}`}>
                  {renderBadge("●", step.tone)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* API + controls */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 14,
            marginBottom: 16
          }}
        >
          <section style={cardBase}>
            <h3 style={sectionTitle}>API & link</h3>
            {loading && <p style={bodyP}>Loading API health…</p>}
            {!loading && error && <p style={{ ...bodyP, color: C.red }}>{error}</p>}
            {!loading && !error && health && (
              <>
                <p style={bodyP}>
                  Status: {renderBadge(health.status, "green")} · {health.service}
                </p>
                <p style={metaP}>
                  Connectivity: {apiConnectivityStatus}
                </p>
              </>
            )}
            <p style={{ ...metaP, marginTop: 10 }}>
              <a href={`${apiBaseUrl}/cited.md`} target="_blank" rel="noopener noreferrer" style={linkStyle}>
                Open cited.md report →
              </a>
            </p>
          </section>

          <section style={cardBase}>
            <h3 style={sectionTitle}>Controls</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <div>
                <p style={labelP}>Simulate</p>
                <button
                  type="button"
                  onClick={() => runSimulatorAction("/simulator/trigger")}
                  disabled={simulatorLoading}
                  style={{ ...btnBase, background: C.surfaceHi, color: C.text }}
                >
                  Trigger Incident
                </button>
              </div>
              <div>
                <p style={labelP}>Reset</p>
                <button
                  type="button"
                  onClick={() => runSimulatorAction("/simulator/reset")}
                  disabled={simulatorLoading}
                  style={{ ...btnBase, background: C.surfaceHi, color: C.text }}
                >
                  Reset Simulator
                </button>
              </div>
              <div>
                <p style={labelP}>Remediate</p>
                <button
                  type="button"
                  onClick={executeAction}
                  disabled={!canExecuteRecommendedAction}
                  style={{
                    ...btnBase,
                    background: `linear-gradient(135deg, #0e7490, #0f766e)`,
                    color: "#f0fdfa",
                    border: `1px solid ${C.cyan}66`
                  }}
                >
                  Execute Recommended Action
                </button>
              </div>
            </div>
            <p style={{ ...metaP, marginTop: 10 }}>
              Web verification: TinyFish-capable (enable server-side for live checks).
            </p>
          </section>
        </div>

        {/* Main grid: terminal feed + two columns of intel */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(12, 1fr)",
            gap: 14
          }}
        >
          <section
            style={{
              ...cardBase,
              gridColumn: "span 12 / auto",
              padding: 0,
              overflow: "hidden"
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                borderBottom: `1px solid ${C.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "rgba(0,0,0,0.25)"
              }}
            >
              <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: C.cyan }} className="sentra-mono">
                § live_event_stream — tail -n 10
              </h3>
              <span style={metaP} className="sentra-mono">
                {lastUpdatedTimestamp ? `t=${lastUpdatedTimestamp}` : "—"}
              </span>
            </div>
            <div
              style={{
                padding: 14,
                minHeight: 200,
                maxHeight: 360,
                overflowY: "auto",
                background: "#020617",
                fontSize: 12,
                lineHeight: 1.5
              }}
            >
              {eventsLoading && (
                <p style={{ margin: 0, color: C.muted, fontFamily: "inherit" }}>Loading…</p>
              )}
              {!eventsLoading && eventsError && (
                <p style={{ margin: 0, color: C.red }}>{eventsError}</p>
              )}
              {!eventsLoading && !eventsError && events.length === 0 && (
                <p style={{ margin: 0, color: C.dim }}>— no stream lines</p>
              )}
              {!eventsLoading && !eventsError && displayedEvents.length > 0 && (
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {displayedEvents.map((event) => (
                    <li
                      key={event.id}
                      style={{
                        borderLeft: `3px solid ${termColor(event.severity)}`,
                        padding: "6px 10px 6px 12px",
                        marginBottom: 8,
                        background: "rgba(15, 23, 42, 0.6)"
                      }}
                      className="sentra-mono"
                    >
                      <span style={{ color: C.dim }}>[{event.timestamp}]</span>{" "}
                      <span style={{ color: termColor(event.severity), fontWeight: 600 }}>{event.severity.toUpperCase()}</span>{" "}
                      <span style={{ color: C.text }}>{event.service}</span>{" "}
                      <span style={{ color: C.muted }}>{event.eventType}</span>
                      <br />
                      <span style={{ color: C.text }}>{event.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>System telemetry</h3>
            <p style={bodyP}>
              Stack: {renderBadge(systemStatus, systemStatus === "Healthy" ? "green" : "red")}{" "}
              <span style={{ color: C.muted, fontSize: 13 }}>· {apiConnectivityStatus}</span>
            </p>
            <p style={bodyP} className="sentra-mono">events: {events.length}</p>
            {lastUpdatedTimestamp && <p style={metaP}>last: {lastUpdatedTimestamp}</p>}
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>Incident detection</h3>
            {currentIncident ? (
              <>
                <p style={{ ...bodyP, fontWeight: 600 }}>{currentIncident.title}</p>
                <p style={bodyP}>
                  Severity:{" "}
                  {renderBadge(
                    currentIncident.severity,
                    currentIncident.severity.toLowerCase() === "high" ? "red" : "gray"
                  )}{" "}
                  · Status:{" "}
                  {renderBadge(
                    currentIncident.status,
                    currentIncident.status.toLowerCase() === "active" ? "orange" : "gray"
                  )}
                </p>
                <p style={metaP} className="sentra-mono">detected: {currentIncident.detectedAt}</p>
              </>
            ) : (
              <p style={{ color: C.dim, margin: 0 }}>No active incident</p>
            )}
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>AI investigation</h3>
            {!currentIncident ? (
              <p style={{ color: C.dim, margin: 0 }}>No active incident. Investigation is not started.</p>
            ) : !currentInvestigation ? (
              <p style={{ color: C.amber, margin: 0 }}>Investigation pending.</p>
            ) : (
              <>
                <p style={bodyP}>{currentInvestigation.summary}</p>
                <p style={bodyP}>
                  <span style={{ color: C.cyan, fontSize: 12 }}>root</span> {currentInvestigation.rootCause}
                </p>
                <p style={bodyP}>
                  Confidence: {Math.round(currentInvestigation.confidence * 100)}% · rec:{" "}
                  {renderBadge(currentInvestigation.recommendedAction, "blue")}
                </p>
              </>
            )}
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>Remediation timeline</h3>
            {!currentIncident ? (
              <p style={{ color: C.dim, margin: 0 }}>No active incident. Timeline is empty.</p>
            ) : sortedActionHistory.length === 0 ? (
              <p style={{ color: C.dim, margin: 0 }}>No action executed yet.</p>
            ) : (
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {sortedActionHistory.map((action, index) => (
                  <li
                    key={`${action.startedAt}-${index}`}
                    style={{
                      border: `1px solid ${C.border}`,
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 8,
                      background: C.surfaceHi
                    }}
                  >
                    <p style={{ margin: "0 0 6px 0" }}>
                      <strong>{getActionTypeLabel(action.actionType)}</strong>{" "}
                      {renderBadge(
                        action.status,
                        action.status === "success"
                          ? "green"
                          : action.status === "failed"
                            ? "red"
                            : action.status === "running"
                              ? "blue"
                              : "gray"
                      )}
                    </p>
                    <p style={{ margin: "0 0 4px 0", fontSize: 13 }}>{action.resultMessage}</p>
                    <p style={metaP} className="sentra-mono">{action.startedAt}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>Shared fixture preview</h3>
            <p style={bodyP} className="sentra-mono">eventType: {normalizedEventFixture.eventType}</p>
            <p style={bodyP} className="sentra-mono">service: {normalizedEventFixture.service}</p>
          </section>

          <section style={{ ...cardBase, gridColumn: "span 6 / auto" }}>
            <h3 style={sectionTitle}>Redis agent context</h3>
            {currentContext ? (
              <>
                <p style={bodyP}>{currentContext.contextSummary}</p>
                <p style={{ ...metaP, fontSize: 12 }}>{currentContext.agentInstruction}</p>
                <p style={bodyP} className="sentra-mono">recentEvents: {currentContext.recentEvents.length} · recentActions: {currentContext.recentActions.length}</p>
              </>
            ) : (
              <p style={{ color: C.dim, margin: 0 }}>Context unavailable.</p>
            )}
            <p style={{ ...metaP, marginTop: 8 }}>
              Backed by the active RuntimeStore provider. In Redis mode, this packet
              is built from Redis-backed events and action history.
            </p>
          </section>

          <section
            style={{
              ...cardBase,
              gridColumn: "span 12 / auto",
              border: `1px solid ${C.borderHi}`,
              boxShadow: `0 0 40px -12px ${C.cyan}33`
            }}
          >
            <h3 style={sectionTitle}>Sponsor integrations</h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12
              }}
            >
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `1px solid rgba(220, 38, 38, 0.35)`,
                  background: "rgba(127, 29, 29, 0.12)"
                }}
              >
                <p style={sponsorTitle}>Redis</p>
                <p style={bodyP}>
                  {sponsorStatus && renderBadge(sponsorStatus.redis.enabled ? "LIVE" : "OFF", sponsorStatus.redis.enabled ? "green" : "gray")}
                </p>
                <p style={metaP} className="sentra-mono">sentra:events / sentra:actions</p>
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `1px solid rgba(124, 58, 237, 0.35)`,
                  background: "rgba(76, 29, 149, 0.12)"
                }}
              >
                <p style={sponsorTitle}>Nexla</p>
                <p style={bodyP}>
                  {sponsorStatus && renderBadge(sponsorStatus.nexla.enabled ? "ON" : "STBY", sponsorStatus.nexla.enabled ? "green" : "gray")}
                </p>
                <p style={metaP} className="sentra-mono">
                  flow {sponsorStatus?.nexla.flowId ?? "600625"} · src {sponsorStatus?.nexla.sourceId ?? "120385"}
                </p>
                <p style={metaP} className="sentra-mono">nexset: {sponsorStatus?.nexla.nexsetId ?? "—"}</p>
                <p style={bodyP}>
                  query-back:{" "}
                  {sponsorStatus &&
                    renderBadge(
                      sponsorStatus.nexla.queryBackEnabled ? "yes" : "no",
                      sponsorStatus.nexla.queryBackEnabled ? "green" : "gray"
                    )}
                </p>
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `1px solid rgba(234, 88, 12, 0.35)`,
                  background: "rgba(120, 53, 15, 0.15)"
                }}
              >
                <p style={sponsorTitle}>TinyFish</p>
                <p style={bodyP}>
                  {sponsorStatus &&
                    renderBadge(sponsorStatus.tinyfish.enabled ? "VERIFY" : "MOCK", sponsorStatus.tinyfish.enabled ? "green" : "gray")}
                </p>
                <p style={metaP}>target: {sponsorStatus?.tinyfish.verificationTarget ?? "Configured server-side"}</p>
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: `1px solid rgba(45, 212, 191, 0.35)`,
                  background: "rgba(6, 78, 59, 0.15)"
                }}
              >
                <p style={sponsorTitle}>cited.md</p>
                <p style={bodyP}>{sponsorStatus && renderBadge("PUBLISH", "green")}</p>
                <p style={metaP}>
                  <a href={`${apiBaseUrl}/cited.md`} target="_blank" rel="noopener noreferrer" style={linkStyle}>
                    Open report
                  </a>
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

const sectionTitle: CSSProperties = {
  margin: "0 0 10px 0",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: C.muted
};

const bodyP: CSSProperties = { margin: "0 0 8px 0", fontSize: 14, lineHeight: 1.5 };

const metaP: CSSProperties = { margin: 0, fontSize: 12, color: C.dim, lineHeight: 1.4 };

const labelP: CSSProperties = { margin: "0 0 6px 0", fontSize: 11, color: C.muted, textTransform: "uppercase" as const, letterSpacing: "0.08em" };

const linkStyle: CSSProperties = { color: C.cyan, fontWeight: 600 };

const sponsorTitle: CSSProperties = {
  margin: "0 0 6px 0",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  color: C.violet
};
