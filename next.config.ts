import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Turbopack rooted on this project (avoids parent lockfile confusion).
  turbopack: {
    root: process.cwd(),
  },
  serverExternalPackages: [
    "playwright",
    "playwright-core",
    "broken-link-checker",
    "@axe-core/playwright",
    "axe-core",
  ],
};

export default nextConfig;
