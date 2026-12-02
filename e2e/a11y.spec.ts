import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { boxesOverlap, emptyStorageState, entryButtons, failOnHydrationErrors } from "./helpers";

test.use({ storageState: emptyStorageState });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("has a 2px cobalt focus ring and 44px targets", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "focus ring on desktop");
  await page.goto("/");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("Tab");
  const contact = page.getByRole("link", { name: "Contact" }).first();
  await expect(contact).toBeFocused();
  const outline = await contact.evaluate((el) => {
    const style = getComputedStyle(el);
    return { width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
  });
  expect(outline.width).toBe("2px");
  expect(outline.offset).toBe("3px");
  expect(outline.color).toMatch(/rgb\(35,\s*64,\s*200\)/);

  const targets = [
    contact,
    page.getByRole("link", { name: "hello@shavitc.com" }),
    (await entryButtons(page)).nth(0),
    page.locator(".merge-counter"),
  ];
  // show counter
  await (await entryButtons(page)).nth(0).scrollIntoViewIfNeeded();
  await expect(page.locator(".merge-counter")).toBeVisible();
  for (const target of targets) {
    const box = await target.boundingBox();
    expect(box, "target should be measurable").toBeTruthy();
    if (!box) continue;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test("the focused skip link is at least 44px at 375 and 1440", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box).toBeTruthy();
  if (!box) return;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test("entry headers stay h3 buttons with merged state in the name", async ({
  page,
}) => {
  await page.goto("/");
  const button = (await entryButtons(page)).nth(0);
  await expect(button).toHaveAttribute("aria-expanded", "true"); // reduced motion: expanded
  await expect(button).toContainText("ready to merge");
  await expect(button.locator("xpath=ancestor::h3")).toHaveCount(1);
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toContainText("merged");
});

test("photo sits after the location line on 375 and nothing overflows", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobile", "375 layout only");
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > 375 + 1);
  expect(overflow).toBe(false);
  const location = page.getByText("Based in Thailand").first();
  const photo = page.locator(".photo-slot");
  const locBox = await location.boundingBox();
  const photoBox = await photo.boundingBox();
  expect(locBox && photoBox).toBeTruthy();
  if (locBox && photoBox) expect(photoBox.y).toBeGreaterThan(locBox.y);
});

test("unmerged entries are collapsed to assistive tech when motion is on", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect((await entryButtons(page)).nth(0)).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("merge nodes do not overlap company names at 375", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "375 layout only");
  async function assertNoOverlap() {
    const entries = page.locator("ol.branches .entry");
    await expect(entries).toHaveCount(12);
    const count = await entries.count();
    for (let index = 0; index < count; index += 1) {
      const entry = entries.nth(index);
      await entry.scrollIntoViewIfNeeded();
      const nodeBox = await entry.locator(".merge-node").boundingBox();
      const orgBox = await entry.locator(".entry__org").boundingBox();
      expect(nodeBox, `node box ${index}`).toBeTruthy();
      expect(orgBox, `org box ${index}`).toBeTruthy();
      if (!nodeBox || !orgBox) continue;
      expect(
        boxesOverlap(nodeBox, orgBox),
        `entry ${index} merge node overlaps the company name`,
      ).toBe(false);
    }
  }

  await page.goto("/");
  await assertNoOverlap();
  await (await entryButtons(page)).nth(0).click();
  await assertNoOverlap();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await assertNoOverlap();
});

test("axe has no violations", async ({ page }) => {
  const done = failOnHydrationErrors(page);
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual(
    [],
  );
  done();
});

test("merge counter stays fully inside the viewport at 375", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "375 counter placement");
  await page.goto("/");
  await (await entryButtons(page)).nth(0).scrollIntoViewIfNeeded();
  const counter = page.locator(".merge-counter");
  await expect(counter).toBeVisible();
  const box = await counter.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (!box || !viewport) return;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 0.5);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 0.5);
  await expect(counter).toContainText("0 of 12 merged");
});

test("email, profile, and product links have 44px targets at 375", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobile", "375 link targets");
  await page.goto("/");
  const targets = [
    page.getByRole("link", { name: "hello@shavitc.com" }),
    page.getByRole("link", { name: "GitHub", exact: true }),
    page.getByRole("link", { name: "Tikal profile" }),
    page.getByRole("link", { name: "orbit-ticket.com" }),
    page.getByRole("link", { name: "github.com/ShavitCohen/team-agent-skills" }),
  ];
  for (const target of targets) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    const label = (await target.textContent()) ?? "link";
    expect(box, label).toBeTruthy();
    if (!box) continue;
    expect(box.width, label).toBeGreaterThanOrEqual(44);
    expect(box.height, label).toBeGreaterThanOrEqual(44);
  }
  // #4 opened the email's line pitch below 450px; a one-line address keeps
  // its 44px box and its text position inside it.
  const email = targets[0];
  const fit = await email.evaluate((el) => {
    const text = el.querySelector(".contact-email__text");
    if (!text) return null;
    const a = el.getBoundingClientRect();
    const rects = text.getClientRects();
    return { height: a.height, lines: rects.length, textOffset: rects[0].top - a.top };
  });
  expect(fit, JSON.stringify(fit)).toBeTruthy();
  expect(fit?.height).toBe(44);
  expect(fit?.lines).toBe(1);
  // Same as before #4: 8px padding minus 6px negative half-leading.
  expect(Math.abs((fit?.textOffset ?? 99) - 2)).toBeLessThanOrEqual(0.6);
});

test("the photo slot aligns with the headline at 1440", async ({ page }) => {
  test.skip(test.info().project.name !== "chromium", "1440 hero alignment");
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  const photo = page.locator(".photo-slot");
  const headingBox = await heading.boundingBox();
  const photoBox = await photo.boundingBox();
  expect(headingBox && photoBox).toBeTruthy();
  if (!headingBox || !photoBox) return;
  expect(Math.abs(photoBox.y - headingBox.y)).toBeLessThan(8);
});

test("the rail ends level with the email address", async ({ page }) => {
  await page.goto("/");
  const email = page.getByRole("link", { name: "hello@shavitc.com" });
  const node = page.locator("#contact .rail-dot--end");
  await email.scrollIntoViewIfNeeded();
  const emailBox = await email.boundingBox();
  const nodeBox = await node.boundingBox();
  expect(emailBox && nodeBox).toBeTruthy();
  if (!emailBox || !nodeBox) return;
  const emailMid = emailBox.y + emailBox.height / 2;
  const nodeMid = nodeBox.y + nodeBox.height / 2;
  expect(Math.abs(emailMid - nodeMid)).toBeLessThan(12);
});


test("the contact rail stays on the main rail and ends at the end node", async ({
  page,
}) => {
  await page.goto("/");
  const contactRail = page.locator("#contact .rail-seg");
  const mainRail = page.locator("#products .rail-seg");
  const endNode = page.locator("#contact .rail-dot--end");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  const contactBox = await contactRail.boundingBox();
  const mainBox = await mainRail.boundingBox();
  const nodeBox = await endNode.boundingBox();
  expect(contactBox && mainBox && nodeBox).toBeTruthy();
  if (!contactBox || !mainBox || !nodeBox) return;
  const contactMidX = contactBox.x + contactBox.width / 2;
  const mainMidX = mainBox.x + mainBox.width / 2;
  const nodeMidX = nodeBox.x + nodeBox.width / 2;
  const nodeMidY = nodeBox.y + nodeBox.height / 2;
  expect(Math.abs(contactMidX - mainMidX)).toBeLessThan(3);
  expect(Math.abs(contactMidX - nodeMidX)).toBeLessThan(3);
  const railBottom = contactBox.y + contactBox.height;
  expect(Math.abs(railBottom - nodeMidY)).toBeLessThan(3);
  const textLocators = [
    page.locator("#contact-heading"),
    page.locator("#contact .type-dek"),
    page.getByRole("link", { name: "hello@shavitc.com" }),
    page.locator("#contact .type-meta").first(),
  ];
  for (const locator of textLocators) {
    const textBox = await locator.boundingBox();
    const label = (await locator.textContent()) ?? "contact text";
    expect(textBox, label).toBeTruthy();
    if (!textBox) continue;
    expect(boxesOverlap(contactBox, textBox), label).toBe(false);
  }
});

test("the email address is fully visible and unclipped at 320", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobile", "narrow-width email layout");
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/");
  const email = page.getByRole("link", { name: "hello@shavitc.com" });
  await email.scrollIntoViewIfNeeded();
  const box = await email.boundingBox();
  expect(box).toBeTruthy();
  if (!box) return;
  expect(box.width).toBeGreaterThan(0);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320 + 0.5);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(812 + 0.5);
  const clip = await email.evaluate((el) => {
    const node = el as HTMLElement;
    const parent = node.closest("#contact");
    if (!parent) return null;
    const r = node.getBoundingClientRect();
    const pr = parent.getBoundingClientRect();
    return {
      overflowingSelf: node.scrollWidth > node.clientWidth + 1,
      clippedByParent:
        r.left < pr.left - 0.5 ||
        r.right > pr.right + 0.5 ||
        r.top < pr.top - 0.5 ||
        r.bottom > pr.bottom + 0.5,
    };
  });
  expect(clip).toBeTruthy();
  expect(clip?.overflowingSelf).toBe(false);
  expect(clip?.clippedByParent).toBe(false);
  await expect(email).toHaveText("hello@shavitc.com");
  const wrap = await email.evaluate((el) => {
    const text = el.querySelector(".contact-email__text");
    if (!text) return null;
    const lines = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top))).size;
    };
    const parts = Array.from(text.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE);
    const style = getComputedStyle(text);
    return {
      hasBreakHint: text.querySelector("wbr") !== null,
      parts: parts.map((n) => ({ text: n.textContent, lines: lines(n) })),
      fragments: text.getClientRects().length,
      lines: lines(text),
      decorationBreak:
        style.getPropertyValue("box-decoration-break") ||
        style.getPropertyValue("-webkit-box-decoration-break"),
      underline: style.backgroundSize,
    };
  });
  expect(wrap).toBeTruthy();
  expect(wrap?.hasBreakHint).toBe(true);
  // Each half stays whole, so a wrap can only happen after the @.
  expect(wrap?.parts).toEqual([
    { text: "hello@", lines: 1 },
    { text: "shavitc.com", lines: 1 },
  ]);
  // The underline is cloned onto every line box, so both lines get one.
  expect(wrap?.decorationBreak).toBe("clone");
  expect(wrap?.underline).toBe("100% 2px");
  expect(wrap?.fragments).toBe(wrap?.lines);

  // #4: line 1's underline must clear line 2's ascenders. Range rects give
  // each line's content box (the underline is its bottom 2px); the ink top of
  // line 2 is its content top plus (font ascent - glyph ascent), measured
  // with canvas text metrics in the same font.
  const gap = await email.evaluate(async (el) => {
    await document.fonts.ready;
    const text = el.querySelector(".contact-email__text");
    if (!text) return null;
    const parts = Array.from(text.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE);
    const rectOf = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects()[0];
    };
    const line1 = rectOf(parts[0]);
    const line2 = rectOf(parts[1]);
    const style = getComputedStyle(text);
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx || !line1 || !line2) return null;
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = ctx.measureText(parts[1].textContent ?? "");
    const inkTop2 = line2.top + (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent);
    return { underlineBottom1: line1.bottom, inkTop2, gap: inkTop2 - line1.bottom };
  });
  expect(gap, JSON.stringify(gap)).toBeTruthy();
  expect(gap?.gap ?? -Infinity, JSON.stringify(gap)).toBeGreaterThanOrEqual(2);
});

test("no horizontal overflow at 320, and the headline fits its column", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/");
  const result = await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const column = h1?.parentElement;
    if (!h1 || !column) return null;
    const col = column.getBoundingClientRect();
    // Text nodes only: the rail dot inside the h1 sits out on the rail by design.
    const rects = Array.from(h1.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .flatMap((n) => {
        const range = document.createRange();
        range.selectNodeContents(n);
        return Array.from(range.getClientRects());
      });
    return {
      textRects: rects.length,
      scrollWidth: document.documentElement.scrollWidth,
      h1Overflow: h1.scrollWidth - h1.clientWidth,
      textLeft: Math.min(...rects.map((r) => r.left)),
      textRight: Math.max(...rects.map((r) => r.right)),
      colLeft: col.left,
      colRight: col.right,
      hyphens: getComputedStyle(h1).hyphens,
    };
  });
  expect(result).toBeTruthy();
  if (!result) return;
  expect(result.scrollWidth).toBeLessThanOrEqual(320);
  expect(result.textRects).toBeGreaterThan(0);
  expect(result.h1Overflow).toBeLessThanOrEqual(0);
  expect(result.textLeft).toBeGreaterThanOrEqual(result.colLeft - 0.5);
  expect(result.textRight).toBeLessThanOrEqual(result.colRight + 0.5);
  expect(result.hyphens).not.toBe("auto");
});

test("the merge counter does not overlap Reset merges at the bottom of the page", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobile", "375 HUD clearance");
  await page.goto("/");
  await page.locator("#selected-work").scrollIntoViewIfNeeded();
  const counter = page.locator(".merge-counter");
  await expect(counter).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const reset = page.getByRole("button", { name: "Reset merges" });
  await expect(reset).toBeVisible();
  const counterBox = await counter.boundingBox();
  const resetBox = await reset.boundingBox();
  expect(counterBox && resetBox).toBeTruthy();
  if (!counterBox || !resetBox) return;
  expect(boxesOverlap(counterBox, resetBox)).toBe(false);
});
