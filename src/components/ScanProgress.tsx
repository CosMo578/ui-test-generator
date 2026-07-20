"use client";

import type { ScanStep, ScanStepStates } from "@/lib/types";

const STEPS: { id: Exclude<ScanStep, "complete">; label: string }[] = [
  { id: "fetching", label: "Fetching" },
  { id: "usability", label: "Usability" },
  { id: "accessibility", label: "Accessibility" },
  { id: "links", label: "Links" },
  { id: "ai-analysis", label: "AI Analysis" },
];

interface ScanProgressProps {
  stepStates: ScanStepStates;
  stepMessages: Partial<Record<Exclude<ScanStep, "complete">, string>>;
}

function circleClass(status: ScanStepStates[keyof ScanStepStates]): string {
  switch (status) {
    case "complete":
      return "bg-emerald-600 text-white";
    case "active":
      return "bg-zinc-900 text-white";
    case "error":
      return "bg-red-600 text-white";
    default:
      return "bg-zinc-200 text-zinc-600";
  }
}

function connectorClass(status: ScanStepStates[keyof ScanStepStates]): string {
  return status === "complete" ? "bg-emerald-400" : "bg-zinc-200";
}

export function ScanProgress({ stepStates, stepMessages }: ScanProgressProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <p className="mb-3 text-sm font-medium text-zinc-700">Scan progress</p>
      <div className="flex items-center gap-2">
        {STEPS.map((step, index) => {
          const status = stepStates[step.id];
          const message = stepMessages[step.id];

          return (
            <div key={step.id} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${circleClass(status)}`}
              >
                {status === "complete" ? "✓" : status === "error" ? "!" : index + 1}
              </div>
              <div className="min-w-0">
                <span
                  className={`block text-xs font-medium ${
                    status === "active"
                      ? "text-zinc-900"
                      : status === "error"
                        ? "text-red-700"
                        : "text-zinc-500"
                  }`}
                >
                  {step.label}
                </span>
                {message && (
                  <span className="block truncate text-[10px] text-zinc-400">{message}</span>
                )}
              </div>
              {index < STEPS.length - 1 && (
                <div className={`mx-1 h-px flex-1 ${connectorClass(status)}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
