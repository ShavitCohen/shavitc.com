import { expect, test, type Page } from "@playwright/test";
import { HEADLINE, emptyStorageState, entryButtons } from "./helpers";

// #2: a hash-based Content-Security-Policy on the static pages. These tests
// fail on any CSP violation, reported either as a console message or as a
// securitypolicyviolation event, on the JS, reduced-motion and no-JS paths.

test.use({ storageState: emptyStorageState });

type Violation = { directive: string; blocked: string; sample: string };

/** Collects CSP violations; call the returned function to assert none. */
async function watchCsp(page: Page) {
  const messages: string[] = [];
  page.on("console", (message) => {
    if (/content security policy/i.test(message.text())) messages.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (/content security policy/i.test(error.message)) messages.push(error.message);
  });
  // Injected over the DevTools protocol, so the policy does not block it.
  await page.addInitScript(() => {
    const store: Violation[] = [];
    (window as unknown as { __csp: Violation[] }).__csp = store;
    document.addEventListener("securitypolicyviolation", (e) => {
      store.push({ directive: e.effectiveDirective, blocked: e.blockedURI, sample: e.sample });
    });
  });
  return async (jsEnabled = true) => {
    const events: Violation[] = jsEnabled
      ? await page.evaluate(() => (window as unknown as { __csp?: Violation[] }).__csp ?? [])
      : [];
    expect(messages, messages.join("\n")).toEqual([]);
    expect(events, JSON.stringify(events)).toEqual([]);
  };
}

async function expectCspHeader(page: Page, path = "/") {
  const response = await page.goto(path);
  expect(response).toBeTruthy();
  const headers = response?.headers() ?? {};
  const csp = headers["content-security-policy"];
  expect(csp, "Content-Security-Policy header").toBeTruthy();
  return csp ?? "";
}

test("the CSP header is strict and the baseline headers remain", async ({ page }) => {
  const csp = await expectCspHeader(page);
  const scriptSrc = csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("script-src "));
  expect(scriptSrc).toBeTruthy();
  expect(scriptSrc).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  expect(csp).not.toMatch(/unsafe-eval/);
  expect(csp).toMatch(/default-src 'self'/);
  expect(csp).toMatch(/object-src 'none'/);
  expect(csp).toMatch(/frame-ancestors 'none'/);
  expect(csp).toMatch(/base-uri 'self'/);
  // The pre-paint motion gate is allowed by hash (src/lib/motion-script.ts).
  expect(scriptSrc).toContain("'sha256-");
  const response = await page.request.get("/");
  const headers = response.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["permissions-policy"]).toMatch(/camera=\(\)/);
});

test("the page hydrates and merges with no CSP violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const check = await watchCsp(page);
  await expectCspHeader(page);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
  const first = (await entryButtons(page)).nth(0);
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
  // The lazy Orbit Ticket logo (img-src 'self') must load.
  const logo = page.locator("img.product__logo");
  await logo.scrollIntoViewIfNeeded();
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
    .toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForLoadState("networkidle");
  await check();
});

test("reduced motion: hydrates with no CSP violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const check = await watchCsp(page);
  await expectCspHeader(page);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", "full");
  await expect(page.getByRole("heading", { level: 1, name: HEADLINE })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForLoadState("networkidle");
  await check();
});

test("an inline script that is not in the policy is blocked", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  const result = await page.evaluate(
    () =>
      new Promise<{ ran: boolean; directive: string }>((resolve) => {
        const w = window as unknown as { __cspProbe?: boolean };
        document.addEventListener(
          "securitypolicyviolation",
          (e) => resolve({ ran: !!w.__cspProbe, directive: e.effectiveDirective }),
          { once: true },
        );
        const s = document.createElement("script");
        s.textContent = "window.__cspProbe = true";
        document.body.append(s);
        setTimeout(() => resolve({ ran: !!w.__cspProbe, directive: "" }), 1000);
      }),
  );
  expect(result).toEqual({ ran: false, directive: "script-src-elem" });
});

test("the 404 page has the CSP and no violations", async ({ page }) => {
  const check = await watchCsp(page);
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  expect(response?.headers()["content-security-policy"]).toBeTruthy();
  await page.waitForLoadState("networkidle");
  await check();
});

test.describe("no JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("no CSP violations, and content stays visible", async ({ page }) => {
    const check = await watchCsp(page);
    await expectCspHeader(page);
    await expect(page.getByRole("heading", { level: 1, name: HEADLINE })).toBeVisible();
    await expect(page.getByRole("link", { name: "hello@shavitc.com" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await check(false);
  });
});
