import { HtmlChecker } from "broken-link-checker";
import type { BrokenLinkIssue, IssueSeverity } from "../types";

interface LinkCheckerResult {
  url?: { original?: string };
  broken?: boolean;
  brokenReason?: string;
}

export function checkBrokenLinks(html: string, baseUrl: string): Promise<BrokenLinkIssue[]> {
  return new Promise((resolve, reject) => {
    const brokenLinks: BrokenLinkIssue[] = [];
    let counter = 0;

    const htmlChecker = new HtmlChecker(
      {
        requestMethodHead: false,
        userAgent: "UI-Test-Generator/1.0",
      },
      {
        link: (result: LinkCheckerResult) => {
          if (!result.broken) return;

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
        complete: () => resolve(brokenLinks),
      },
    );

    try {
      htmlChecker.scan(html, new URL(baseUrl));
    } catch (error) {
      reject(error);
    }
  });
}
