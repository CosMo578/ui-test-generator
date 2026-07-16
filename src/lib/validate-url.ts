import { z } from "zod";

const urlSchema = z.string().url("Please enter a valid URL");

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase();

  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  if (host === "127.0.0.1" || host.startsWith("127.")) {
    return true;
  }

  if (host === "::1" || host === "0.0.0.0") {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }

  return false;
}

export function validateScanUrl(input: string): { ok: true; url: URL } | { ok: false; error: string } {
  const parsed = urlSchema.safeParse(input.trim());
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? "Invalid URL" };
  }

  let url: URL;
  try {
    url = new URL(parsed.data);
  } catch {
    return { ok: false, error: "Invalid URL" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http and https URLs are supported" };
  }

  if (isPrivateHost(url.hostname)) {
    return { ok: false, error: "Private and local URLs are not allowed" };
  }

  return { ok: true, url };
}
