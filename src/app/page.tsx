"use client";

import { useState } from "react";
import type { ScanResult, ScanStep } from "@/lib/types";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ScanProgress } from "@/components/ScanProgress";
import { UrlInputForm } from "@/components/UrlInputForm";

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState<ScanStep>("fetching");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  async function handleScan() {
    setLoading(true);
    setError(null);
    setResult(null);
    setActiveStep("fetching");

    const stepTimers = [
      setTimeout(() => setActiveStep("usability"), 1500),
      setTimeout(() => setActiveStep("accessibility"), 4000),
      setTimeout(() => setActiveStep("links"), 8000),
      setTimeout(() => setActiveStep("ai-analysis"), 12000),
    ];

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Scan failed");
      }

      setResult(data as ScanResult);
      setActiveStep("complete");
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : "Scan failed");
      setActiveStep("fetching");
    } finally {
      stepTimers.forEach(clearTimeout);
      setLoading(false);
    }
  }

  return (
    <div className="min-w-[1024px] flex-1 bg-zinc-100">
      <div className="mx-auto flex min-h-full max-w-6xl flex-col gap-8 px-8 py-10">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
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

        {loading && <ScanProgress activeStep={activeStep} />}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {result && <ResultsDashboard result={result} />}
      </div>
    </div>
  );
}
