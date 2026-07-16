import { NextResponse } from "next/server";
import { z } from "zod";
import { generatePdfReport } from "@/lib/report/generate-pdf";
import type { ScanResult } from "@/lib/types";

export const runtime = "nodejs";

const scanResultSchema = z.object({
  url: z.string(),
  pageTitle: z.string(),
  scannedAt: z.string(),
  loadTime: z.object({
    domContentLoaded: z.number(),
    load: z.number(),
  }),
  issues: z.object({
    accessibility: z.array(z.any()),
    usability: z.array(z.any()),
    brokenLinks: z.array(z.any()),
  }),
  gemini: z
    .object({
      explanations: z.array(z.any()),
      testScenarios: z.array(z.any()),
    })
    .nullable(),
  summary: z.object({
    totalIssues: z.number(),
    bySeverity: z.object({
      critical: z.number(),
      serious: z.number(),
      moderate: z.number(),
      minor: z.number(),
    }),
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = scanResultSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid scan result payload" }, { status: 400 });
    }

    const pdfBytes = generatePdfReport(parsed.data as ScanResult);
    const filename = `ui-test-report-${Date.now()}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate report";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
