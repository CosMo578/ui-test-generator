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
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-zinc-900 sm:text-2xl">Scan Results</h2>
          <p className="mt-1 text-sm break-words text-zinc-600">
            {result.pageTitle} — scanned {new Date(result.scannedAt).toLocaleString()}
          </p>
        </div>
        <DownloadReportButton result={result} className="w-full shrink-0 sm:w-auto" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
    <div className="rounded-xl border border-zinc-200 bg-white p-3 sm:p-4">
      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500 sm:text-xs">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold text-zinc-900 sm:mt-2 sm:text-2xl">{value}</p>
    </div>
  );
}
