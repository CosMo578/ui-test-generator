import type { Issue, IssueSeverity, ScanResult, ScanSummary } from "./types";
import { validateScanUrl } from "./validate-url";
import { runCheerioChecks } from "./scanners/cheerio-checks";
import { runPlaywrightScan } from "./scanners/playwright-scan";
import { checkBrokenLinks } from "./scanners/link-checker";
import { analyzeWithGemini } from "./gemini/analyze";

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

export async function runScan(urlInput: string): Promise<ScanResult> {
  const validation = validateScanUrl(urlInput);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const url = validation.url.toString();

  const [html, playwrightResult] = await Promise.all([
    fetchPageHtml(url),
    runPlaywrightScan(url),
  ]);

  const cheerioResult = runCheerioChecks(html);
  const brokenLinks = await checkBrokenLinks(html, url);

  const allIssues: Issue[] = [
    ...playwrightResult.accessibilityIssues,
    ...cheerioResult.issues,
    ...brokenLinks,
  ];

  const gemini = await analyzeWithGemini({
    url,
    pageTitle: cheerioResult.pageTitle,
    loadTime: playwrightResult.loadTime,
    issues: allIssues,
  });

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
