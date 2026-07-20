import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import type { Issue, IssueSeverity, LoadTime } from "../types";
import type { Page } from "playwright";

function mapAxeImpact(impact: string | null | undefined): IssueSeverity {
  switch (impact) {
    case "critical":
      return "critical";
    case "serious":
      return "serious";
    case "moderate":
      return "moderate";
    default:
      return "minor";
  }
}

async function runAxeAnalysis(page: Page) {
  try {
    return await new AxeBuilder({ page }).analyze();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const retryWithLegacy =
      message.includes("newContext") ||
      message.includes("popup blockers") ||
      message.includes("popup");

    if (!retryWithLegacy) {
      throw error;
    }

    return new AxeBuilder({ page }).setLegacyMode().analyze();
  }
}

export async function runPlaywrightScan(url: string): Promise<{
  loadTime: LoadTime;
  accessibilityIssues: Issue[];
}> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });

    const loadTime = await page.evaluate(() => {
      const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (!entry) {
        return { domContentLoaded: 0, load: 0 };
      }
      return {
        domContentLoaded: Math.round(entry.domContentLoadedEventEnd - entry.startTime),
        load: Math.round(entry.loadEventEnd - entry.startTime),
      };
    });

    const axeResults = await runAxeAnalysis(page);

    let counter = 0;
    const accessibilityIssues: Issue[] = axeResults.violations.flatMap((violation) =>
      violation.nodes.map((node) => {
        counter += 1;
        return {
          id: `accessibility-${counter}`,
          category: "accessibility" as const,
          rule: violation.id,
          description: violation.description,
          selector: Array.isArray(node.target) ? node.target.join(", ") : String(node.target),
          element: node.html,
          severity: mapAxeImpact(violation.impact),
          helpUrl: violation.helpUrl,
          metadata: {
            help: violation.help,
            failureSummary: node.failureSummary ?? "",
          },
        };
      }),
    );

    return { loadTime, accessibilityIssues };
  } finally {
    await context.close();
    await browser.close();
  }
}
