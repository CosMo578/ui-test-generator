import type { ScanLogEntry, ScanResult, ScanStep, ScanStepStates } from "./types";
import type { ScanStreamEvent } from "./scan-logger";

type ProgressStep = Exclude<ScanStep, "complete">;

const INITIAL_STEP_STATES: ScanStepStates = {
  fetching: "pending",
  usability: "pending",
  accessibility: "pending",
  links: "pending",
  "ai-analysis": "pending",
};

export interface ScanStreamHandlers {
  onStep?: (
    step: ProgressStep,
    status: ScanStepStates[keyof ScanStepStates],
    message?: string,
  ) => void;
  onLog?: (entry: ScanLogEntry) => void;
}

export async function consumeScanStream(
  response: Response,
  handlers: ScanStreamHandlers,
): Promise<ScanResult> {
  if (!response.body) {
    throw new Error("Scan response had no body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: ScanResult | null = null;
  let streamError: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.trim()) continue;

      let event: ScanStreamEvent;
      try {
        event = JSON.parse(line) as ScanStreamEvent;
      } catch {
        console.error("[scan-client] Failed to parse stream event:", line);
        continue;
      }

      switch (event.type) {
        case "step":
          handlers.onStep?.(event.step, event.status, event.message);
          break;
        case "log":
          handlers.onLog?.(event.entry);
          if (event.entry.level === "error") {
            console.error("[scan]", event.entry.message);
          } else if (event.entry.level === "warn") {
            console.warn("[scan]", event.entry.message);
          } else {
            console.info("[scan]", event.entry.message);
          }
          break;
        case "complete":
          result = event.result as ScanResult;
          break;
        case "error":
          streamError = event.message;
          console.error("[scan] Error:", event.message);
          if (event.details) {
            console.error(event.details);
          }
          handlers.onLog?.({
            timestamp: new Date().toISOString(),
            level: "error",
            step: event.step,
            message: event.message,
          });
          if (event.step) {
            handlers.onStep?.(event.step, "error", event.message);
          }
          break;
      }
    }
  }

  if (result) return result;
  throw new Error(streamError ?? "Scan failed");
}

export { INITIAL_STEP_STATES };
