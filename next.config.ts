import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { buildCsp, CSP_HASHES_FILE, CSP_PASS_ENV } from "./src/lib/csp.mjs";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

type CspHashes = {
  buildId: string;
  scripts: string[];
  styles: string[];
  styleAttrs: string[];
};

/**
 * Hash-based CSP (#2). Only the second pass of scripts/build.mjs reads the
 * hashes, so a plain `next build` or `next dev` ships no CSP header rather
 * than a stale one that would block hydration.
 */
function readCspHashes(): CspHashes | null {
  if (!process.env[CSP_PASS_ENV]) return null;
  const file = path.join(process.cwd(), CSP_HASHES_FILE);
  return JSON.parse(fs.readFileSync(file, "utf8")) as CspHashes;
}

const cspHashes = readCspHashes();

const nextConfig: NextConfig = {
  // Pass 2 reuses the pass-1 build id so the prerendered HTML (which embeds
  // it) is byte-identical to the HTML the CSP hashes were taken from.
  ...(cspHashes ? { generateBuildId: async () => cspHashes.buildId } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Inline the small global stylesheet so first paint is not blocked
    // on a CSS request (LCP is the headline).
    inlineCss: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: cspHashes
          ? [...securityHeaders, { key: "Content-Security-Policy", value: buildCsp(cspHashes) }]
          : securityHeaders,
      },
    ];
  },
};

export default nextConfig;
export { securityHeaders };
