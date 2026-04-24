import type { ActionExecutionResult, NormalizedEvent } from "@sentra/shared";

export interface RuntimeStore {
  getEvents(): NormalizedEvent[];
  setEvents(events: NormalizedEvent[]): void;
  getActionHistory(): ActionExecutionResult[];
  setActionHistory(actions: ActionExecutionResult[]): void;
  clearActionHistory(): void;
}

export function createInMemoryRuntimeStore(
  initialEvents: NormalizedEvent[]
): RuntimeStore {
  let events: NormalizedEvent[] = [...initialEvents];
  let actionHistory: ActionExecutionResult[] = [];

  return {
    getEvents() {
      return [...events];
    },
    setEvents(nextEvents) {
      events = [...nextEvents];
    },
    getActionHistory() {
      return [...actionHistory];
    },
    setActionHistory(actions) {
      actionHistory = [...actions];
    },
    clearActionHistory() {
      actionHistory = [];
    }
  };
}

let runtimeStore: RuntimeStore = createInMemoryRuntimeStore([]);

export function getRuntimeStore(): RuntimeStore {
  return runtimeStore;
}

export function setRuntimeStore(store: RuntimeStore): void {
  runtimeStore = store;
}

export function initializeRuntimeStore(initialEvents: NormalizedEvent[]): void {
  runtimeStore.setEvents(initialEvents);
}
