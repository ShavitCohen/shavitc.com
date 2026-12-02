import { expect, test } from "vitest";
import { securityHeaders } from "../../next.config";

test("baseline security headers are defined", () => {
  const byKey = Object.fromEntries(
    securityHeaders.map((header) => [header.key, header.value]),
  );
  expect(byKey["X-Content-Type-Options"]).toBe("nosniff");
  expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  expect(byKey["X-Frame-Options"]).toBe("DENY");
  expect(byKey["Permissions-Policy"]).toMatch(/camera=\(\)/);
});
