import type { Store } from "./store";
import { stamp } from "./data";

/** Adds a line to the Project Management change log. */
export const recordChange = (store: Store, code: string, taskId: string, event: string, details: object) =>
  store.update("changes", (rows) => [...rows, {
    "Timestamp": stamp(), "Project Code": code, "Task ID": taskId, "Event": event, "Details": JSON.stringify(details),
  }]);
