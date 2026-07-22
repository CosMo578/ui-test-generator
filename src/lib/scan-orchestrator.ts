import type { BrokenLinkIssue, Issue, IssueSeverity, ScanResult, ScanSummary } from "./types";
import { validateScanUrl } from "./validate-url";
import { runCheerioChecks } from "./scanners/cheerio-checks";
import { runPlaywrightScan } from "./scanners/playwright-scan";
import { checkBrokenLinks } from "./scanners/link-checker";
import { analyzeWithGemini } from "./gemini/analyze";
import { createScanLogger, type ScanEmitter } from "./scan-logger";

const FETCH_TIMEOUT_MS = 15000;
const USER_AGENT = "UI-Test-Generator/1.0";

function buildSummary(issues: Issue[]): ScanSummary {
  const bySeverity: Record<IssueSeverity, number> = {
    critical: 0,
    serious: 0,
    moderate: 0,
    minor: 0,
  };

  for (const issue of issues) {
    bySeverity[issue.severity] += 1;
  }

  return {
    totalIssues: issues.length,
    bySeverity,
  };
}

async function fetchPageHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: controller.signal,
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL (${response.status})`);
    }

    return response.text();
  } finally {
    clearTimeout(timeout);
  }
}

export async function runScan(urlInput: string, emit?: ScanEmitter): Promise<ScanResult> {
  const { log, setStep, logError } = createScanLogger(emit);

  setStep("fetching", "active", "Validating URL");
  const validation = validateScanUrl(urlInput);
  if (!validation.ok) {
    logError(new Error(validation.error), "fetching", "URL validation failed");
    throw new Error(validation.error);
  }

  const url = validation.url.toString();
  log("info", `Starting scan for ${url}`);

  setStep("fetching", "active", "Downloading page HTML");
  setStep("accessibility", "active", "Launching browser for accessibility scan");

  const emptyPlaywrightResult = {
    loadTime: { domContentLoaded: 0, load: 0 },
    accessibilityIssues: [] as Issue[],
  };

  const htmlTask = fetchPageHtml(url)
    .then((html) => {
      setStep("fetching", "complete", "Page HTML downloaded");
      log("info", `Fetched HTML (${html.length} bytes)`, "fetching");
      return html;
    })
    .catch((error) => {
      setStep("fetching", "error", "Failed to download page HTML");
      logError(error, "fetching", "HTML fetch failed");
      throw error;
    });

  const playwrightTask = runPlaywrightScan(url)
    .then((result) => {
      setStep(
        "accessibility",
        "complete",
        `Found ${result.accessibilityIssues.length} accessibility issues`,
      );
      log(
        "info",
        `Load time: DOMContentLoaded ${result.loadTime.domContentLoaded}ms, full load ${result.loadTime.load}ms`,
        "accessibility",
      );
      return result;
    })
    .catch((error) => {
      // Soft-fail: usability/links/Gemini can still run without axe results.
      const message = error instanceof Error ? error.message : "Accessibility scan failed";
      setStep("accessibility", "complete", "Skipped — browser scan failed");
      log("warn", `Playwright/axe skipped: ${message}`, "accessibility");
      if (error instanceof Error && error.stack) {
        console.warn("[scan:accessibility]", error.stack);
      }
      return emptyPlaywrightResult;
    });

  let html: string;
  let playwrightResult: Awaited<ReturnType<typeof runPlaywrightScan>>;

  try {
    [html, playwrightResult] = await Promise.all([htmlTask, playwrightTask]);
  } catch (error) {
    // Only HTML fetch failures reach here now — Playwright soft-fails above.
    throw error instanceof Error ? error : new Error("Scan failed while fetching page HTML");
  }

  setStep("usability", "active", "Running Cheerio usability checks");
  let cheerioResult: ReturnType<typeof runCheerioChecks>;
  try {
    cheerioResult = runCheerioChecks(html);
    setStep(
      "usability",
      "complete",
      `Found ${cheerioResult.issues.length} usability issues`,
    );
  } catch (error) {
    setStep("usability", "error", "Usability checks failed");
    logError(error, "usability", "Cheerio checks failed");
    throw error instanceof Error ? error : new Error("Usability checks failed");
  }

  setStep("links", "active", "Checking links on page");
  let brokenLinks: BrokenLinkIssue[] = [];
  try {
    brokenLinks = await checkBrokenLinks(html, url);
    setStep("links", "complete", `Found ${brokenLinks.length} broken links`);
  } catch (error) {
    // Soft-fail: continue the scan with whatever we have (usually []).
    const message = error instanceof Error ? error.message : "Broken link check failed";
    setStep("links", "complete", "Skipped — link checker failed");
    log("warn", `Broken link check skipped: ${message}`, "links");
    if (error instanceof Error && error.stack) {
      console.warn("[scan:links]", error.stack);
    }
    brokenLinks = [];
  }

  const allIssues: Issue[] = [
    ...playwrightResult.accessibilityIssues,
    ...cheerioResult.issues,
    ...brokenLinks,
  ];

  setStep("ai-analysis", "active", "Generating explanations with Gemini");
  let gemini: Awaited<ReturnType<typeof analyzeWithGemini>>;
  try {
    gemini = await analyzeWithGemini({
      url,
      pageTitle: cheerioResult.pageTitle,
      loadTime: playwrightResult.loadTime,
      issues: allIssues,
    });

    if (gemini) {
      setStep(
        "ai-analysis",
        "complete",
        `Generated ${gemini.explanations.length} explanations and ${gemini.testScenarios.length} test scenarios`,
      );
    } else {
      setStep("ai-analysis", "complete", "Gemini enrichment skipped or unavailable");
      log("warn", "Gemini returned no enrichment — scan will continue with raw findings", "ai-analysis");
    }
  } catch (error) {
    setStep("ai-analysis", "error", "Gemini analysis failed");
    logError(error, "ai-analysis", "Gemini analysis failed");
    throw error instanceof Error ? error : new Error("Gemini analysis failed");
  }

  log("info", `Scan complete — ${allIssues.length} total issues found`);

  return {
    url,
    pageTitle: cheerioResult.pageTitle,
    scannedAt: new Date().toISOString(),
    loadTime: playwrightResult.loadTime,
    issues: {
      accessibility: playwrightResult.accessibilityIssues,
      usability: cheerioResult.issues,
      brokenLinks,
    },
    gemini,
    summary: buildSummary(allIssues),
  };
}
