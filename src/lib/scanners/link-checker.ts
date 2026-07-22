import { HtmlChecker } from "broken-link-checker";
import type { BrokenLinkIssue, IssueSeverity } from "../types";

interface LinkCheckerResult {
  url?: { original?: string };
  broken?: boolean;
  brokenReason?: string;
}

const LINK_CHECK_TIMEOUT_MS = 60000;

/**
 * broken-link-checker + urlobj can throw async TypeErrors (Object.keys(null))
 * on pages with odd/empty hrefs. We treat those as soft failures by resolving
 * with whatever links were collected so far.
 */
export function checkBrokenLinks(html: string, baseUrl: string): Promise<BrokenLinkIssue[]> {
  return new Promise((resolve, reject) => {
    const brokenLinks: BrokenLinkIssue[] = [];
    let counter = 0;
    let settled = false;

    const finish = (result: BrokenLinkIssue[], error?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      process.off("unhandledRejection", onUnhandledRejection);

      if (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
        return;
      }

      resolve(result);
    };

    const onUnhandledRejection = (reason: unknown) => {
      // Capture BLC/urlobj crashes that escape the library's promise chain.
      const message = reason instanceof Error ? reason.message : String(reason);
      if (message.includes("Cannot convert undefined or null to object")) {
        finish(brokenLinks);
        return;
      }
      finish(brokenLinks, reason);
    };

    process.on("unhandledRejection", onUnhandledRejection);

    const timeout = setTimeout(() => {
      finish(brokenLinks);
    }, LINK_CHECK_TIMEOUT_MS);

    try {
      const htmlChecker = new HtmlChecker(
        {
          requestMethodHead: false,
          userAgent:
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        },
        {
          link: (result: LinkCheckerResult) => {
            if (settled || !result.broken) return;

            counter += 1;
            brokenLinks.push({
              id: `broken-link-${counter}`,
              category: "broken-link",
              rule: "dead-link",
              description: `Broken link detected (${result.brokenReason ?? "unknown"})`,
              url: result.url?.original ?? "unknown",
              brokenReason: result.brokenReason ?? "unknown",
              severity: "moderate" satisfies IssueSeverity,
              metadata: {
                url: result.url?.original ?? "unknown",
              },
            });
          },
          complete: () => finish(brokenLinks),
        },
      );

      // Pass a string — broken-link-checker/urlobj mishandles URL objects and
      // some query-less hrefs when the base is not a plain string.
      htmlChecker.scan(html, baseUrl);
    } catch (error) {
      finish(brokenLinks, error);
    }
  });
}
