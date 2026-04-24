import type { NormalizedEvent } from "@sentra/shared";

type NexlaNotification = {
  id: string | number;
  type?: string;
  message?: string;
  created_at?: string;
  resource_type?: string;
  resource_id?: string | number;
  [key: string]: unknown;
};

type NexlaNotificationsResponse = {
  notifications?: NexlaNotification[];
};

type NexlaSampleRecord = Record<string, unknown> & {
  id?: string | number;
  source?: string;
  message?: string;
  created_at?: string;
  timestamp?: string;
  type?: string;
  resource_type?: string;
  resource_id?: string | number;
  raw_message?: Record<string, unknown> | string;
};

type NexlaSamplesResponse = {
  records?: NexlaSampleRecord[];
};

const fallbackNexlaEvents: NormalizedEvent[] = [
  {
    id: "nexla-evt-1001",
    source: "nexla",
    message: "Nexla stream reports normal API latency baseline.",
    severity: "info",
    timestamp: "2026-04-24T13:00:00Z",
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      pipeline: "sentra-runtime-events",
      region: "us-west-2"
    }
  },
  {
    id: "nexla-evt-1002",
    source: "nexla",
    message: "Nexla stream detected elevated API timeout rate.",
    severity: "error",
    timestamp: "2026-04-24T13:01:00Z",
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      pipeline: "sentra-runtime-events",
      threshold: "timeout_rate>5%"
    }
  }
];

function getSeverity(input: {
  type?: string;
  message?: string;
}): NormalizedEvent["severity"] {
  const type = String(input.type ?? "").toLowerCase();
  const message = String(input.message ?? "").toLowerCase();

  if (type.includes("failure") || message.includes("error")) {
    return "error";
  }

  if (type.includes("success")) {
    return "info";
  }

  return "warning";
}

function toNormalizedEvent(notification: NexlaNotification): NormalizedEvent {
  return {
    id: `nexla-${notification.id}`,
    source: "nexla",
    message: String(notification.message ?? "Nexla notification received."),
    severity: getSeverity(notification),
    timestamp: String(notification.created_at ?? new Date(0).toISOString()),
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      type: notification.type ?? null,
      resource_type: notification.resource_type ?? null,
      resource_id: notification.resource_id ?? null,
      raw: notification
    }
  };
}

function toQueryEvent(record: NexlaSampleRecord, index: number): NormalizedEvent {
  const raw =
    typeof record.raw_message === "string"
      ? ({ raw_message_text: record.raw_message } as Record<string, unknown>)
      : (record.raw_message ?? record);

  const rawObj =
    raw && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : ({} as Record<string, unknown>);

  const id = rawObj.id ?? record.id ?? `sample-${index}`;
  const source = String(rawObj.source ?? record.source ?? "sentra-redis");
  const message = String(
    rawObj.message ?? record.message ?? "Nexla query-back record received."
  );
  const timestamp = String(
    rawObj.timestamp ??
      rawObj.created_at ??
      record.timestamp ??
      record.created_at ??
      new Date(0).toISOString()
  );
  const type = String(rawObj.type ?? record.type ?? "");

  return {
    id: `nexla-${id}`,
    source,
    message,
    severity: getSeverity({ type, message }),
    timestamp,
    service: "sentra-api",
    eventType: "alert",
    metadata: {
      type,
      resource_type: String(
        rawObj.resource_type ?? record.resource_type ?? ""
      ) || null,
      resource_id: String(rawObj.resource_id ?? record.resource_id ?? "") || null,
      raw
    }
  };
}

export async function fetchNexlaEvents(): Promise<NormalizedEvent[]> {
  const apiKey = process.env.NEXLA_API_KEY;

  if (!apiKey) {
    return fallbackNexlaEvents.map((event) => ({ ...event }));
  }

  const url = new URL("https://api.nexla.io/api/v1/notifications");
  url.searchParams.set("page", "1");
  url.searchParams.set("per_page", "10");

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`Nexla notifications request failed with ${response.status}`);
    }

    const data = (await response.json()) as NexlaNotificationsResponse;
    const notifications = Array.isArray(data.notifications)
      ? data.notifications
      : [];

    if (notifications.length === 0) {
      return fallbackNexlaEvents.map((event) => ({ ...event }));
    }

    return notifications.map(toNormalizedEvent);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[nexla] Failed to fetch notifications: ${message}`);
    return fallbackNexlaEvents.map((event) => ({ ...event }));
  }
}

export async function queryNexlaEvents(): Promise<NormalizedEvent[]> {
  const apiKey = process.env.NEXLA_API_KEY;
  const nexsetId = process.env.NEXLA_NEXSET_ID;

  if (!apiKey || !nexsetId) {
    return [];
  }

  const url = `https://api.nexla.io/api/v1/data_sets/${nexsetId}/samples?count=50&live=false&include_metadata=false`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Nexla samples request failed with ${response.status}`);
    }

    const data = (await response.json()) as NexlaSamplesResponse;
    const records = Array.isArray(data.records) ? data.records : [];
    return records.map(toQueryEvent);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[nexla] Query-back failed: ${message}`);
    return [];
  }
}
