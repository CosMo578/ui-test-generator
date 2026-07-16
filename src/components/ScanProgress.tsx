"use client";

import type { ScanStep } from "@/lib/types";

const STEPS: { id: ScanStep; label: string }[] = [
  { id: "fetching", label: "Fetching" },
  { id: "usability", label: "Usability" },
  { id: "accessibility", label: "Accessibility" },
  { id: "links", label: "Links" },
  { id: "ai-analysis", label: "AI Analysis" },
];

interface ScanProgressProps {
  activeStep: ScanStep;
}

function stepIndex(step: ScanStep): number {
  if (step === "complete") return STEPS.length;
  return STEPS.findIndex((item) => item.id === step);
}

export function ScanProgress({ activeStep }: ScanProgressProps) {
  const current = stepIndex(activeStep);

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <p className="mb-3 text-sm font-medium text-zinc-700">Scan progress</p>
      <div className="flex items-center gap-2">
        {STEPS.map((step, index) => {
          const isComplete = index < current;
          const isActive = index === current;

          return (
            <div key={step.id} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                  isComplete
                    ? "bg-emerald-600 text-white"
                    : isActive
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {isComplete ? "✓" : index + 1}
              </div>
              <span
                className={`text-xs font-medium ${
                  isActive ? "text-zinc-900" : "text-zinc-500"
                }`}
              >
                {step.label}
              </span>
              {index < STEPS.length - 1 && (
                <div className={`mx-1 h-px flex-1 ${isComplete ? "bg-emerald-400" : "bg-zinc-200"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
