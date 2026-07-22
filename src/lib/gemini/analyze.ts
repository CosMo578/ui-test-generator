import { z } from "zod";
import type { GeminiEnrichment, Issue, LoadTime } from "../types";
import { getGeminiModel } from "./client";

const geminiResponseSchema = z.object({
  explanations: z.array(
    z.object({
      issueId: z.string(),
      plainEnglish: z.string(),
      userImpact: z.string(),
      suggestedFix: z.string(),
    }),
  ),
  testScenarios: z.array(
    z.object({
      title: z.string(),
      steps: z.array(z.string()),
      expectedResult: z.string(),
      priority: z.enum(["high", "medium", "low"]),
    }),
  ),
});

function buildFindingsSummary(issues: Issue[]): string {
  if (issues.length === 0) return "No issues detected.";

  return issues
    .slice(0, 50)
    .map(
      (issue) =>
        `- [${issue.id}] (${issue.category}/${issue.rule}, ${issue.severity}): ${issue.description}${
          issue.selector ? ` at ${issue.selector}` : ""
        }`,
    )
    .join("\n");
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]) return fenced[1].trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return text.slice(start, end + 1);
  }

  return text.trim();
}

export async function analyzeWithGemini(input: {
  url: string;
  pageTitle: string;
  loadTime: LoadTime;
  issues: Issue[];
}): Promise<GeminiEnrichment | null> {
  const model = getGeminiModel();
  if (!model) return null;

  const prompt = `You are a UX and accessibility expert reviewing a website scan.

URL: ${input.url}
Page title: ${input.pageTitle}
Load time: DOMContentLoaded ${input.loadTime.domContentLoaded}ms, full load ${input.loadTime.load}ms

Detected issues:
${buildFindingsSummary(input.issues)}

Return ONLY valid JSON with this exact shape:
{
  "explanations": [
    {
      "issueId": "issue id from the list",
      "plainEnglish": "simple explanation",
      "userImpact": "how this affects users",
      "suggestedFix": "actionable fix"
    }
  ],
  "testScenarios": [
    {
      "title": "test scenario title",
      "steps": ["step 1", "step 2"],
      "expectedResult": "what should happen",
      "priority": "high|medium|low"
    }
  ]
}

Provide explanations for the most important issues (up to 15).
Generate 3-6 contextual manual test scenarios based on the findings.`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = geminiResponseSchema.parse(JSON.parse(extractJson(text)));
    return parsed;
  } catch (error) {
    console.error("Error analyzing with Gemini:", error);
    return null;
  }
}
