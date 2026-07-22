"use client";

import { useState } from "react";
import type { ScanLogEntry, ScanResult, ScanStep, ScanStepStates } from "@/lib/types";
import { consumeScanStream, INITIAL_STEP_STATES } from "@/lib/scan-client";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ScanLogPanel } from "@/components/ScanLogPanel";
import { ScanProgress } from "@/components/ScanProgress";
import { UrlInputForm } from "@/components/UrlInputForm";

type ActiveStep = Exclude<ScanStep, "complete">;

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [stepStates, setStepStates] = useState<ScanStepStates>(INITIAL_STEP_STATES);
  const [stepMessages, setStepMessages] = useState<Partial<Record<ActiveStep, string>>>({});
  const [logs, setLogs] = useState<ScanLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  function updateStep(step: ActiveStep, status: ScanStepStates[ActiveStep], message?: string) {
    setStepStates((prev) => ({ ...prev, [step]: status }));
    if (message) {
      setStepMessages((prev) => ({ ...prev, [step]: message }));
    }
  }

  async function handleScan() {
    setLoading(true);
    setError(null);
    setResult(null);
    setLogs([]);
    setStepStates(INITIAL_STEP_STATES);
    setStepMessages({});

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const message = data.error ?? `Scan request failed (${response.status})`;
        console.error("[scan-client]", message);
        throw new Error(message);
      }

      const scanResult = await consumeScanStream(response, {
        onStep: updateStep,
        onLog: (entry) => setLogs((prev) => [...prev, entry]),
      });

      setResult(scanResult);
    } catch (scanError) {
      const message = scanError instanceof Error ? scanError.message : "Scan failed";
      setError(message);
      setLogs((prev) => [
        ...prev,
        {
          timestamp: new Date().toISOString(),
          level: "error",
          message,
        },
      ]);
      console.error("[scan-client] Scan failed:", scanError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full flex-1 overflow-x-hidden bg-zinc-100">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-8 md:px-8 md:py-10">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            UI Test Generator
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-zinc-600">
            Scan any publicly accessible website for accessibility violations and usability
            issues. Results include plain-English explanations, generated test scenarios, and a
            downloadable PDF report.
          </p>
        </header>

        <UrlInputForm
          url={url}
          loading={loading}
          onUrlChange={setUrl}
          onSubmit={handleScan}
        />

        {(loading || logs.length > 0) && (
          <ScanProgress stepStates={stepStates} stepMessages={stepMessages} />
        )}

        {(loading || logs.length > 0) && <ScanLogPanel logs={logs} />}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-800">
            {error}
          </div>
        )}

        {result && <ResultsDashboard result={result} />}
      </div>
    </div>
  );
}
