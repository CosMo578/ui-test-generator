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
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
        <p className="mt-2 text-sm text-zinc-500">No issues found.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
      <div className="mt-4 space-y-4">
        {issues.map((issue) => {
          const explanation = getExplanation(explanations, issue.id);
          return (
            <article key={issue.id} className="rounded-lg border border-zinc-100 bg-zinc-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-zinc-900">{issue.rule}</p>
                  <p className="mt-1 text-sm text-zinc-600">{issue.description}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${severityClass(issue.severity)}`}
                >
                  {issue.severity}
                </span>
              </div>
              {issue.selector && (
                <p className="mt-2 text-xs text-zinc-500">Selector: {issue.selector}</p>
              )}
              {"url" in issue && typeof issue.url === "string" && (
                <p className="mt-2 text-xs text-zinc-500">URL: {issue.url}</p>
              )}
              {issue.element && (
                <pre className="mt-2 overflow-x-auto rounded bg-zinc-900 p-2 text-xs text-zinc-100">
                  {issue.element}
                </pre>
              )}
              {explanation && (
                <div className="mt-3 rounded-md border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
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
