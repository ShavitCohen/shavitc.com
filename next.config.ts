import type { NextConfig } from "next";

// A nonce-based Content-Security-Policy is deferred: Next 16 emits inline
// Flight payload scripts, so a static sha256 allowlist of only the
// data-motion script would block hydration. The motion script itself is
// hashed in src/lib/motion-script.ts for when CSP is added with nonces.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Inline the small global stylesheet so first paint is not blocked
    // on a CSS request (LCP is the headline).
    inlineCss: true,
  },
  turbopack: {
    // Official logo SVGs are static files (URLs), not inlined into JS.
    rules: {
      "*.svg": { type: "asset" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
export { securityHeaders };
