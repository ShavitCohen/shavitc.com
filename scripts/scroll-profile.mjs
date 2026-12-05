// Scroll profiler for the homepage: frame times, long tasks, CLS and pin wobble.
// Usage: node scripts/scroll-profile.mjs <baseUrl> <label> [out.json]
// Requires a running server (next start) and Playwright's Chromium.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:3322";
const label = process.argv[3] ?? "run";
const out = process.argv[4];
const THROTTLE = Number(process.env.CPU_THROTTLE ?? 4);

const init = () => {
  const w = window;
  w.__m = { frames: [], long: [], cls: 0, shifts: 0, y: [], pins: [] };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__m.long.push(e.duration))).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => {
      if (!e.hadRecentInput) {
        w.__m.cls += e.value;
        w.__m.shifts += 1;
      }
    }),
  ).observe({ type: "layout-shift", buffered: true });
  w.__rec = false;
  let last = 0;
  const loop = (t) => {
    if (w.__rec) {
      if (last) w.__m.frames.push(t - last);
      w.__m.y.push(scrollY);
      const stages = [".levels__stage", ".mergeline__stage"].map((s) => document.querySelector(s));
      // Where a perfect pin would put the stage: stuck at 0 while its container covers the screen.
      w.__m.pins.push(
        stages.map((el) => {
          if (!el) return null;
          const top = el.getBoundingClientRect().top;
          const h = el.getBoundingClientRect().height;
          const c = el.parentElement.getBoundingClientRect();
          const ideal = c.top >= 0 ? c.top : c.bottom - h >= 0 ? 0 : c.bottom - h;
          return [Math.round(top * 10) / 10, Math.round(ideal * 10) / 10];
        }),
      );
    }
    last = t;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};

function pct(a, p) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

function summarize(m, dir) {
  const f = m.frames;
  const dropped = f.filter((d) => d > 25).length; // > ~1.5 frames at 60 Hz
  const jank = f.filter((d) => d > 50).length;
  let backwards = 0;
  for (let i = 1; i < m.y.length; i++) if ((dir > 0 && m.y[i] < m.y[i - 1] - 0.5) || (dir < 0 && m.y[i] > m.y[i - 1] + 0.5)) backwards++;
  // Pin error: how far the stage is from where a perfect pin would hold it, per frame.
  let pinErrMax = 0;
  let pinErrFrames = 0;
  for (const row of m.pins) {
    for (const v of row) {
      if (!v) continue;
      if (Math.abs(v[1]) > 1200) continue;
      const e = Math.abs(v[0] - v[1]);
      if (e > 1) pinErrFrames++;
      pinErrMax = Math.max(pinErrMax, e);
    }
  }
  return {
    frames: f.length,
    avgMs: +(f.reduce((a, b) => a + b, 0) / Math.max(1, f.length)).toFixed(1),
    p95Ms: +pct(f, 95).toFixed(1),
    p99Ms: +pct(f, 99).toFixed(1),
    maxMs: +Math.max(0, ...f).toFixed(1),
    droppedOver25ms: dropped,
    jankOver50ms: jank,
    droppedPct: +((dropped / Math.max(1, f.length)) * 100).toFixed(1),
    longTasks: m.long.length,
    longTaskMs: Math.round(m.long.reduce((a, b) => a + b, 0)),
    cls: +m.cls.toFixed(4),
    layoutShifts: m.shifts,
    backwardsScrollFrames: backwards,
    pinErrorFrames: pinErrFrames,
    pinErrorMaxPx: +pinErrMax.toFixed(1),
  };
}

const browser = await chromium.launch({ headless: true });
const result = { label, base, throttle: THROTTLE };

async function run(name, ctxOpts, driver) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  await page.addInitScript(init);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const cdp = await ctx.newCDPSession(page);
  await page.goto(base, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.getAttribute("data-scenes") === "on", null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const loadCls = await page.evaluate(() => window.__m.cls);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const s = { name, pageHeight: total, loadCls: +loadCls.toFixed(4) };
  for (const dir of [1, -1]) {
    await page.evaluate(() => {
      window.__m.frames = [];
      window.__m.long = [];
      window.__m.y = [];
      window.__m.pins = [];
      window.__m.cls = 0;
      window.__m.shifts = 0;
      window.__rec = true;
    });
    await driver(page, cdp, dir, total);
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      window.__rec = false;
      return window.__m;
    });
    s[dir > 0 ? "down" : "up"] = summarize(m, dir);
  }
  result[name] = s;
  await ctx.close();
}

const wheelDriver = async (page, _cdp, dir, total) => {
  await page.mouse.move(720, 450);
  const step = 80; // notch-sized wheel events, like a mouse wheel / trackpad flick
  const n = Math.ceil(total / step) + 6;
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, dir * step);
    await page.waitForTimeout(16);
  }
};

const touchDriver = async (page, cdp, dir) => {
  const swipes = 40;
  for (let i = 0; i < swipes; i++) {
    await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 500, yDistance: -dir * 500, speed: 1800, gestureSourceType: "touch" });
  }
};

// Responsiveness: after the wheel stops, how long until the page and the pinned track stop moving.
async function lag() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(base, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.getAttribute("data-scenes") === "on", null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(1500);
  await page.mouse.move(720, 450);
  const samples = [];
  for (let rep = 0; rep < 5; rep++) {
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(16);
    }
    const r = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const track = document.querySelector("[data-layer='track']");
          const t0 = performance.now();
          let lastY = scrollY;
          let lastX = new DOMMatrix(getComputedStyle(track).transform).m41;
          let yAt = 0;
          let xAt = 0;
          const tick = () => {
            const now = performance.now() - t0;
            const y = scrollY;
            const x = new DOMMatrix(getComputedStyle(track).transform).m41;
            if (Math.abs(y - lastY) > 0.3) yAt = now;
            if (Math.abs(x - lastX) > 0.3) xAt = now;
            lastY = y;
            lastX = x;
            if (now > 2500) resolve({ scrollSettleMs: Math.round(yAt), trackSettleMs: Math.round(xAt) });
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    samples.push(r);
  }
  const avg = (k) => Math.round(samples.reduce((a, b) => a + b[k], 0) / samples.length);
  result.lag = { scrollSettleMs: avg("scrollSettleMs"), trackSettleMs: avg("trackSettleMs"), note: "ms after the last wheel event until the page / the pinned track stop moving (avg of 5)" };
  await ctx.close();
}
await lag();
if (process.env.LAG_ONLY) {
  await browser.close();
  console.log(JSON.stringify(result));
  process.exit(0);
}
await run("desktop-1440x900-wheel", { viewport: { width: 1440, height: 900 } }, wheelDriver);
await run("phone-390x844-touch", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, touchDriver);

await browser.close();
const json = JSON.stringify(result, null, 2);
if (out) await writeFile(out, json);
console.log(json);
