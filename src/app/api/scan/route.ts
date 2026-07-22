import { NextResponse } from "next/server";
import { z } from "zod";
import type { ScanStreamEvent } from "@/lib/scan-logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const scanRequestSchema = z.object({
  url: z.string().min(1),
});

function encodeEvent(event: ScanStreamEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    console.error("[scan] GEMINI_API_KEY is not configured");
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured. Add it to .env.local." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    console.error("[scan] Invalid JSON body received");
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    console.error("[scan] Missing URL in request");
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  // Dynamic import keeps Playwright/axe out of the route module graph at boot,
  // which avoids Turbopack "handler is not a function" failures.
  const { runScan } = await import("@/lib/scan-orchestrator");

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ScanStreamEvent) => {
        try {
          controller.enqueue(encodeEvent(event));
        } catch {
          // Client may have disconnected.
        }
      };

      try {
        const result = await runScan(parsed.data.url, emit);
        emit({ type: "complete", result });
      } catch (error) {
        const err = error instanceof Error ? error : new Error("Scan failed");
        console.error("[scan] Scan failed:", err.message);
        if (err.stack) {
          console.error(err.stack);
        }
        emit({
          type: "error",
          message: err.message,
          details: err.stack,
        });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
