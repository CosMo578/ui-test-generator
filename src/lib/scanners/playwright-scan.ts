import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import type { Issue, IssueSeverity, LoadTime } from "../types";
import type { Page } from "playwright";

const NAVIGATION_TIMEOUT_MS = 60000;
const SETTLE_TIMEOUT_MS = 5000;
const LOAD_TIMEOUT_MS = 20000;

const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

const BLOCKED_RESOURCE_TYPES = new Set(["image", "media", "font"]);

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

async function blockHeavyResources(page: Page) {
  await page.route("**/*", (route) => {
    if (BLOCKED_RESOURCE_TYPES.has(route.request().resourceType())) {
      return route.abort();
    }
    return route.continue();
  });
}

export async function runPlaywrightScan(url: string): Promise<{
  loadTime: LoadTime;
  accessibilityIssues: Issue[];
}> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: DESKTOP_USER_AGENT,
    viewport: { width: 1280, height: 800 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  try {
    await blockHeavyResources(page);

    // "commit" returns as soon as the response is received — avoids hanging on
    // heavy WordPress sites that never fire DOMContentLoaded in headless Chromium.
    await page.goto(url, { waitUntil: "commit", timeout: NAVIGATION_TIMEOUT_MS });

    // Give the DOM a short window to parse before axe runs.
    await page.waitForLoadState("domcontentloaded", { timeout: SETTLE_TIMEOUT_MS }).catch(() => {
      // Continue anyway — axe can still analyze a partial DOM.
    });

    // Wait for the window "load" event so loadEventEnd is populated when possible.
    // If it never fires (slow third-parties), we still fall back below.
    await page.waitForLoadState("load", { timeout: LOAD_TIMEOUT_MS }).catch(() => {
      // Keep going — metrics will use a fallback for full load.
    });

    const loadTime = await page.evaluate(() => {
      const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (!entry) {
        return { domContentLoaded: 0, load: Math.round(performance.now()) };
      }

      const domContentLoaded =
        entry.domContentLoadedEventEnd > 0
          ? entry.domContentLoadedEventEnd - entry.startTime
          : 0;

      // loadEventEnd stays 0 until the load event fires. Prefer it when available;
      // otherwise use navigation duration or elapsed time since page time origin.
      let load = 0;
      if (entry.loadEventEnd > 0) {
        load = entry.loadEventEnd - entry.startTime;
      } else if (entry.duration > 0) {
        load = entry.duration;
      } else {
        load = performance.now() - entry.startTime;
      }

      return {
        domContentLoaded: Math.round(Math.max(0, domContentLoaded)),
        load: Math.round(Math.max(0, load)),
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
