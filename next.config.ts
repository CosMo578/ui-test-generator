import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "playwright",
    "playwright-core",
    "broken-link-checker",
    "@axe-core/playwright",
    "axe-core",
  ],
};

export default nextConfig;
