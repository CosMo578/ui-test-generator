export type IssueSeverity = "critical" | "serious" | "moderate" | "minor";

export type IssueCategory = "accessibility" | "usability" | "broken-link";

export interface Issue {
  id: string;
  category: IssueCategory;
  rule: string;
  description: string;
  selector?: string;
  element?: string;
  severity: IssueSeverity;
  helpUrl?: string;
  metadata?: Record<string, string>;
}

export interface LoadTime {
  domContentLoaded: number;
  load: number;
}

export interface BrokenLinkIssue extends Issue {
  category: "broken-link";
  url: string;
  brokenReason: string;
}

export interface GeminiExplanation {
  issueId: string;
  plainEnglish: string;
  userImpact: string;
  suggestedFix: string;
}

export interface TestScenario {
  title: string;
  steps: string[];
  expectedResult: string;
  priority: "high" | "medium" | "low";
}

export interface GeminiEnrichment {
  explanations: GeminiExplanation[];
  testScenarios: TestScenario[];
}

export interface ScanSummary {
  totalIssues: number;
  bySeverity: Record<IssueSeverity, number>;
}

export interface ScanResult {
  url: string;
  pageTitle: string;
  scannedAt: string;
  loadTime: LoadTime;
  issues: {
    accessibility: Issue[];
    usability: Issue[];
    brokenLinks: BrokenLinkIssue[];
  };
  gemini: GeminiEnrichment | null;
  summary: ScanSummary;
}

export type ScanStep =
  | "fetching"
  | "usability"
  | "accessibility"
  | "links"
  | "ai-analysis"
  | "complete";

export type StepStatus = "pending" | "active" | "complete" | "error";

export interface ScanLogEntry {
  timestamp: string;
  level: "info" | "warn" | "error";
  step?: Exclude<ScanStep, "complete">;
  message: string;
}

export type ScanStepStates = Record<Exclude<ScanStep, "complete">, StepStatus>;
