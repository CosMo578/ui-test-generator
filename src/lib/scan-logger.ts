import type { ScanLogEntry, ScanStep, StepStatus } from "./types";

type ProgressStep = Exclude<ScanStep, "complete">;

export type ScanStreamEvent =
  | { type: "step"; step: ProgressStep; status: StepStatus; message?: string }
  | { type: "log"; entry: ScanLogEntry }
  | { type: "complete"; result: unknown }
  | { type: "error"; message: string; step?: ProgressStep; details?: string };

export type ScanEmitter = (event: ScanStreamEvent) => void;

function formatConsolePrefix(step?: ProgressStep): string {
  return step ? `[scan:${step}]` : "[scan]";
}

export function createScanLogger(emit?: ScanEmitter) {
  function log(level: ScanLogEntry["level"], message: string, step?: ProgressStep) {
    const entry: ScanLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      step,
      message,
    };

    emit?.({ type: "log", entry });

    const prefix = formatConsolePrefix(step);
    if (level === "error") {
      console.error(prefix, message);
    } else if (level === "warn") {
      console.warn(prefix, message);
    } else {
      console.info(prefix, message);
    }
  }

  function setStep(step: ProgressStep, status: StepStatus, message?: string) {
    emit?.({ type: "step", step, status, message });
    log("info", message ?? `${step}: ${status}`, step);
  }

  function logError(error: unknown, step?: ProgressStep, context?: string) {
    const err = error instanceof Error ? error : new Error(String(error));
    const message = context ? `${context}: ${err.message}` : err.message;

    log("error", message, step);

    if (err.stack) {
      console.error(formatConsolePrefix(step), err.stack);
    }

    emit?.({
      type: "error",
      message,
      step,
      details: err.stack,
    });
  }

  return { log, setStep, logError };
}
