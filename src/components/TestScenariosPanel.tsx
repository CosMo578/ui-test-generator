"use client";

import type { TestScenario } from "@/lib/types";

interface TestScenariosPanelProps {
  scenarios: TestScenario[];
}

export function TestScenariosPanel({ scenarios }: TestScenariosPanelProps) {
  if (scenarios.length === 0) {
    return (
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h3 className="text-lg font-semibold text-zinc-900">Generated Test Scenarios</h3>
        <p className="mt-2 text-sm text-zinc-500">No test scenarios were generated.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-lg font-semibold text-zinc-900">Generated Test Scenarios</h3>
      <div className="mt-4 space-y-4">
        {scenarios.map((scenario) => (
          <article key={scenario.title} className="rounded-lg border border-zinc-100 bg-zinc-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-medium text-zinc-900">{scenario.title}</h4>
              <span className="rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700">
                {scenario.priority}
              </span>
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-zinc-700">
              {scenario.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-zinc-600">
              <span className="font-medium text-zinc-800">Expected:</span> {scenario.expectedResult}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
