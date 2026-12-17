import type { NextConfig } from "next";

/**
 * Response headers for every route. There is deliberately no Content-Security-
 * Policy yet: Next's inline bootstrap scripts, Monaco's workers and Pyodide's
 * WebAssembly each need careful allowances, and a policy that is loose enough
 * to work everywhere buys little. Tracked in docs/ROADMAP.md.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The practice room records with the microphone; nothing else is needed.
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
