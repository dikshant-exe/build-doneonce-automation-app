import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server that the desktop app can carry.
  output: "standalone",
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*", "./node_modules/playwright-core/**/*"] },
  outputFileTracingExcludes: { "/*": ["./data/**/*", "./tests/**/*", "./docs/**/*", "./electron/**/*", "./release/**/*", "./build/**/*"] },
};

export default nextConfig;
