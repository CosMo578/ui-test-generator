"use client";

import type { ScanLogEntry } from "@/lib/types";

interface ScanLogPanelProps {
  logs: ScanLogEntry[];
}

function levelClass(level: ScanLogEntry["level"]): string {
  switch (level) {
    case "error":
      return "text-red-700";
    case "warn":
      return "text-amber-700";
    default:
      return "text-zinc-600";
  }
}

export function ScanLogPanel({ logs }: ScanLogPanelProps) {
  if (logs.length === 0) return null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 sm:p-4">
      <p className="mb-3 text-sm font-medium text-zinc-700">Scan log</p>
      <div className="max-h-40 space-y-1 overflow-y-auto font-mono text-[11px] sm:max-h-48 sm:text-xs">
        {logs.map((entry, index) => (
          <div
            key={`${entry.timestamp}-${index}`}
            className={`break-words ${levelClass(entry.level)}`}
          >
            <span className="text-zinc-400">
              {new Date(entry.timestamp).toLocaleTimeString()}
              {entry.step ? ` [${entry.step}]` : ""}
            </span>{" "}
            {entry.message}
          </div>
        ))}
      </div>
    </div>
  );
}
