"use client";

import type { ScanResult } from "@/lib/types";
import { DownloadReportButton } from "./DownloadReportButton";
import { IssueSection } from "./IssueSection";
import { TestScenariosPanel } from "./TestScenariosPanel";

interface ResultsDashboardProps {
  result: ScanResult;
}

export function ResultsDashboard({ result }: ResultsDashboardProps) {
  const explanations = result.gemini?.explanations ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-zinc-900">Scan Results</h2>
          <p className="mt-1 text-sm text-zinc-600">
            {result.pageTitle} — scanned {new Date(result.scannedAt).toLocaleString()}
          </p>
        </div>
        <DownloadReportButton result={result} />
      </div>

      <div className="grid grid-cols-4 gap-4">
        <SummaryCard label="Total Issues" value={result.summary.totalIssues.toString()} />
        <SummaryCard
          label="DOMContentLoaded"
          value={`${result.loadTime.domContentLoaded} ms`}
        />
        <SummaryCard label="Full Load" value={`${result.loadTime.load} ms`} />
        <SummaryCard
          label="Broken Links"
          value={result.issues.brokenLinks.length.toString()}
        />
      </div>

      <IssueSection
        title="Accessibility"
        issues={result.issues.accessibility}
        explanations={explanations}
      />
      <IssueSection
        title="Usability"
        issues={result.issues.usability}
        explanations={explanations}
      />
      <IssueSection
        title="Broken Links"
        issues={result.issues.brokenLinks}
        explanations={explanations}
      />
      <TestScenariosPanel scenarios={result.gemini?.testScenarios ?? []} />
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
