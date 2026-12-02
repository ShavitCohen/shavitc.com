// Hash-based Content-Security-Policy for the prerendered (static) pages (#2).
//
// Plain ESM so next.config.ts, the build script, and tests share one source.
// The hashes come from scripts/build.mjs: pass 1 builds, collects the sha256 of
// every inline executable <script> and inline <style> in the prerendered HTML,
// and pass 2 rebuilds with the same build id and serves this policy.

/** File written by scripts/build.mjs between the two build passes (gitignored). */
export const CSP_HASHES_FILE = ".csp-hashes.json";

/** Set by scripts/build.mjs for the second pass only. */
export const CSP_PASS_ENV = "SHAVITC_CSP_PASS";

/**
 * @param {{ scripts: string[], styles: string[], styleAttrs?: string[] }} hashes
 *   "sha256-…" sources. styleAttrs are inline style="" values (Next's
 *   built-in 404 page uses them); they need 'unsafe-hashes', which still
 *   allows only those exact attribute values.
 * @returns {string}
 */
export function buildCsp(hashes) {
  const quote = (list) => [...new Set(list)].sort().map((h) => `'${h}'`);
  const styleAttrs = hashes.styleAttrs ?? [];
  const directives = [
    ["default-src", "'self'"],
    ["script-src", "'self'", ...quote(hashes.scripts)],
    [
      "style-src",
      "'self'",
      ...quote(hashes.styles),
      ...(styleAttrs.length ? ["'unsafe-hashes'", ...quote(styleAttrs)] : []),
    ],
    ["img-src", "'self'", "data:"],
    ["font-src", "'self'"],
    ["connect-src", "'self'"],
    ["manifest-src", "'self'"],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ];
  return directives.map((d) => d.join(" ")).join("; ");
}

/**
 * Inline content that CSP governs in one HTML document. JSON-LD and other
 * non-JavaScript data blocks are not executed, so they are not listed.
 * @param {string} html
 * @returns {{ scripts: string[], styles: string[], styleAttrs: string[] }}
 *   raw inline bodies and decoded style attribute values
 */
export function inlineBlocks(html) {
  const scripts = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = attrs.match(/\stype\s*=\s*"([^"]*)"/i)?.[1]?.toLowerCase();
    if (type && !["text/javascript", "module", "application/javascript"].includes(type)) continue;
    scripts.push(m[2]);
  }
  const styles = [];
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) styles.push(m[1]);
  const styleAttrs = [];
  for (const m of html.matchAll(/<[a-z][^<>]*?\sstyle="([^"]*)"/gi)) styleAttrs.push(decodeAttr(m[1]));
  return { scripts, styles, styleAttrs };
}

/** Decode the entities React emits in attribute values. */
function decodeAttr(value) {
  return value.replace(/&(quot|amp|lt|gt|#x27|#39);/g, (_, e) =>
    ({ quot: '"', amp: "&", lt: "<", gt: ">", "#x27": "'", "#39": "'" })[e],
  );
}
