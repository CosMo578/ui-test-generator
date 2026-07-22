"use client";

import type { TestScenario } from "@/lib/types";

interface TestScenariosPanelProps {
  scenarios: TestScenario[];
}

export function TestScenariosPanel({ scenarios }: TestScenariosPanelProps) {
  if (scenarios.length === 0) {
    return (
      <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
        <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">
          Generated Test Scenarios
        </h3>
        <p className="mt-2 text-sm text-zinc-500">No test scenarios were generated.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
      <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">
        Generated Test Scenarios
      </h3>
      <div className="mt-4 space-y-3 sm:space-y-4">
        {scenarios.map((scenario) => (
          <article
            key={scenario.title}
            className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 sm:p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <h4 className="min-w-0 break-words font-medium text-zinc-900">{scenario.title}</h4>
              <span className="w-fit shrink-0 rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700">
                {scenario.priority}
              </span>
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-zinc-700">
              {scenario.steps.map((step) => (
                <li key={step} className="break-words">
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm break-words text-zinc-600">
              <span className="font-medium text-zinc-800">Expected:</span> {scenario.expectedResult}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
