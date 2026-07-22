"use client";

import type { GeminiExplanation, Issue } from "@/lib/types";

interface IssueSectionProps {
  title: string;
  issues: Issue[];
  explanations: GeminiExplanation[];
}

function severityClass(severity: Issue["severity"]): string {
  switch (severity) {
    case "critical":
      return "bg-red-100 text-red-800";
    case "serious":
      return "bg-orange-100 text-orange-800";
    case "moderate":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

function getExplanation(explanations: GeminiExplanation[], issueId: string) {
  return explanations.find((item) => item.issueId === issueId);
}

export function IssueSection({ title, issues, explanations }: IssueSectionProps) {
  if (issues.length === 0) {
    return (
      <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
        <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">{title}</h3>
        <p className="mt-2 text-sm text-zinc-500">No issues found.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
      <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">{title}</h3>
      <div className="mt-4 space-y-3 sm:space-y-4">
        {issues.map((issue) => {
          const explanation = getExplanation(explanations, issue.id);
          return (
            <article
              key={issue.id}
              className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 sm:p-4"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div className="min-w-0">
                  <p className="break-words font-medium text-zinc-900">{issue.rule}</p>
                  <p className="mt-1 text-sm break-words text-zinc-600">{issue.description}</p>
                </div>
                <span
                  className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${severityClass(issue.severity)}`}
                >
                  {issue.severity}
                </span>
              </div>
              {issue.selector && (
                <p className="mt-2 text-xs break-all text-zinc-500">Selector: {issue.selector}</p>
              )}
              {"url" in issue && typeof issue.url === "string" && (
                <p className="mt-2 text-xs break-all text-zinc-500">URL: {issue.url}</p>
              )}
              {issue.element && (
                <pre className="mt-2 max-w-full overflow-x-auto rounded bg-zinc-900 p-2 text-xs whitespace-pre-wrap break-all text-zinc-100 sm:whitespace-pre sm:break-normal">
                  {issue.element}
                </pre>
              )}
              {explanation && (
                <div className="mt-3 rounded-md border border-blue-100 bg-blue-50 p-3 text-sm break-words text-blue-900">
                  <p>{explanation.plainEnglish}</p>
                  <p className="mt-2 text-blue-800">Impact: {explanation.userImpact}</p>
                  <p className="mt-1 text-blue-800">Fix: {explanation.suggestedFix}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
