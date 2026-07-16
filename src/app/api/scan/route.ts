import { NextResponse } from "next/server";
import { z } from "zod";
import { runScan } from "@/lib/scan-orchestrator";

export const runtime = "nodejs";
export const maxDuration = 120;

const scanRequestSchema = z.object({
  url: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured. Add it to .env.local." },
        { status: 500 },
      );
    }

    const body = await request.json();
    const parsed = scanRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const result = await runScan(parsed.data.url);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scan failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
