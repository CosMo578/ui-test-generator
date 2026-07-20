import { z } from "zod";
import { runScan } from "@/lib/scan-orchestrator";
import type { ScanStreamEvent } from "@/lib/scan-logger";

export const runtime = "nodejs";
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
    return Response.json(
      { error: "GEMINI_API_KEY is not configured. Add it to .env.local." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    console.error("[scan] Invalid JSON body received");
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    console.error("[scan] Missing URL in request");
    return Response.json({ error: "URL is required" }, { status: 400 });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ScanStreamEvent) => {
        controller.enqueue(encodeEvent(event));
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
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
