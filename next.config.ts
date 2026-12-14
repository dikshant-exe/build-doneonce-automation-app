import type { NextConfig } from "next";

// Nothing is loaded from the internet and no other site may frame the app.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // A self-contained server that the desktop app can carry.
  output: "standalone",
  poweredByHeader: false,
  images: { unoptimized: true }, // no image library to ship
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  experimental: { proxyClientMaxBodySize: "50mb" },
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*", "./node_modules/playwright-core/**/*"] },
  outputFileTracingExcludes: { "/*": ["./node_modules/sharp/**/*", "./node_modules/@img/**/*", "./data/**/*", "./tests/**/*", "./docs/**/*", "./electron/**/*", "./release/**/*", "./build/**/*"] },
};

export default nextConfig;
