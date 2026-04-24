import type { ActionExecutionResult, NormalizedEvent } from "@sentra/shared";
import { createClient } from "redis";
import type { RuntimeStore } from "../runtime-store";

const EVENTS_KEY = "sentra:events";
const ACTIONS_KEY = "sentra:actions";

function parseJsonArray<T>(value: string | null, key: string): T[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (error) {
    console.error(`[redis-runtime-store] Failed to parse key "${key}":`, error);
    return [];
  }
}

export async function createRedisRuntimeStore(): Promise<RuntimeStore> {
  const client = createClient({ url: process.env.REDIS_URL });
  client.on("error", (error) => {
    console.error("[redis-runtime-store] Redis client error:", error);
  });

  try {
    await client.connect();
  } catch (error) {
    console.error("[redis-runtime-store] Failed to connect to Redis:", error);
    throw error;
  }

  const [eventsRaw, actionsRaw] = await Promise.all([
    client.get(EVENTS_KEY),
    client.get(ACTIONS_KEY)
  ]);

  let eventsCache = parseJsonArray<NormalizedEvent>(eventsRaw, EVENTS_KEY);
  let actionsCache = parseJsonArray<ActionExecutionResult>(actionsRaw, ACTIONS_KEY);

  const writeInBackground = (key: string, value: unknown) => {
    void client.set(key, JSON.stringify(value)).catch((error) => {
      console.error(`[redis-runtime-store] Failed background write for "${key}":`, error);
    });
  };

  return {
    getEvents() {
      return [...eventsCache];
    },
    setEvents(events) {
      eventsCache = [...events];
      writeInBackground(EVENTS_KEY, eventsCache);
    },
    getActionHistory() {
      return [...actionsCache];
    },
    setActionHistory(actions) {
      actionsCache = [...actions];
      writeInBackground(ACTIONS_KEY, actionsCache);
    },
    clearActionHistory() {
      actionsCache = [];
      writeInBackground(ACTIONS_KEY, actionsCache);
    }
  };
}
