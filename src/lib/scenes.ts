/**
 * Scroll scenes for the v2 "Levels" design. Loaded with dynamic imports so
 * GSAP, ScrollTrigger and Lenis never block first paint. Only transform and
 * opacity are animated. Colours stay in theme.css: scenes toggle classes and
 * opacity, they never set a colour.
 */
type Cleanup = () => void;

const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);

export async function startScenes(): Promise<Cleanup> {
  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("lenis"),
  ]);
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ lerp: 0.12, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  const raf = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const ctx = gsap.context(() => {
    heroScene(gsap);
    hudXp(gsap, ScrollTrigger);
    levelsScene(gsap);
    bonusScene(gsap);
    mergeLineScene(gsap);
  });
  document.documentElement.setAttribute("data-scenes", "on");
  ScrollTrigger.refresh();

  return () => {
    ctx.revert();
    gsap.ticker.remove(raf);
    lenis.destroy();
    document.documentElement.removeAttribute("data-scenes");
    document.querySelectorAll(".is-scene").forEach((el) => el.classList.remove("is-scene"));
  };
}

type Gsap = typeof import("gsap").gsap;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;

/** Firewatch parallax: far layers move with the page more slowly than near ones. */
function heroScene(gsap: Gsap) {
  const hero = q("[data-scene='hero']");
  if (!hero) return;
  const st = { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 };
  // yPercent of the hero height the layer lags behind the page (0 = moves with the page).
  const lag: Record<string, number> = {
    sun: 0.72,
    name: 0.58,
    "ridge-1": 0.46,
    "ridge-2": 0.32,
    player: 0.26,
    "ridge-3": 0.14,
  };
  for (const [layer, amount] of Object.entries(lag)) {
    const el = q(`[data-layer='${layer}']`, hero);
    if (el) gsap.to(el, { y: () => hero.offsetHeight * amount, ease: "none", scrollTrigger: st });
  }
  const dusk = q("[data-layer='dusk']", hero);
  if (dusk) gsap.fromTo(dusk, { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: st });
  const start = q(".hero__start", hero);
  if (start) gsap.to(start, { opacity: 0, ease: "none", scrollTrigger: { ...st, end: "15% top" } });
}

function hudXp(gsap: Gsap, ScrollTrigger: ST) {
  const fill = q("[data-hud-xp]");
  if (!fill) return;
  const set = gsap.quickSetter(fill, "scaleX");
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => set(0.04 + 0.96 * self.progress),
  });
}

/** Vertical scroll walks Player 1 sideways through the levels (newest first). */
function levelsScene(gsap: Gsap) {
  const section = q("[data-scene='levels']");
  const stage = section && q(".levels__stage", section);
  const track = section && q("[data-layer='track']", section);
  if (!section || !stage || !track) return;
  section.classList.add("is-scene");

  const skyline = q("[data-layer='skyline']", section);
  const hills = q("[data-layer='hills']", section);
  const ground = q("[data-layer='ground']", section);
  const sprite = q(".sprite", section);
  const year = q("[data-levels-year]", section);
  const hudLevel = q("[data-hud-level]");
  const items = Array.from(track.querySelectorAll<HTMLElement>(":scope > li"));

  const setTrack = gsap.quickSetter(track, "x", "px");
  const setSky = skyline && gsap.quickSetter(skyline, "x", "px");
  const setHills = hills && gsap.quickSetter(hills, "x", "px");
  const setGround = ground && gsap.quickSetter(ground, "x", "px");
  const wrap = (value: number, period: number) => (period > 0 ? -(value % period) : 0);

  let distance = 0;
  // Travel until the last level stands where the first one started.
  const measure = () => {
    const first = items[0];
    const last = items[items.length - 1];
    distance = first && last ? Math.max(0, last.offsetLeft - first.offsetLeft) : 0;
  };
  measure();

  let lastIndex = -1;
  let lastFrame = -1;
  const proxy = { p: 0 };
  const render = () => {
    const x = proxy.p * distance;
    setTrack(-x);
    if (setSky && skyline) setSky(wrap(x * 0.2, skyline.getBoundingClientRect().width / 2));
    if (setHills && hills) setHills(wrap(x * 0.5, hills.getBoundingClientRect().width / 2));
    if (setGround) setGround(wrap(x, 128));
    const frame = Math.floor(x / 48) % 2;
    if (sprite && frame !== lastFrame) {
      sprite.classList.toggle("sprite--step", frame === 1);
      lastFrame = frame;
    }
    const index = Math.min(items.length - 1, Math.max(0, Math.round((x / Math.max(distance, 1)) * (items.length - 1))));
    if (index !== lastIndex) {
      lastIndex = index;
      const tag = items[index]?.dataset.levelTag ?? "";
      const org = items[index]?.dataset.levelOrg ?? "";
      if (year) year.dataset.ghost = org;
      if (hudLevel) hudLevel.textContent = tag ? tag.split(" · ")[0] + (org ? ` · ${org}` : "") : "";
      items.forEach((item, i) => item.classList.toggle("is-active", i === index));
    }
  };

  gsap.to(proxy, {
    p: 1,
    ease: "none",
    onUpdate: render,
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => `+=${distance * 1.1}`,
      pin: stage,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
      onLeave: () => hudLevel && (hudLevel.textContent = ""),
      onLeaveBack: () => hudLevel && (hudLevel.textContent = ""),
      onEnter: () => (lastIndex = -1),
      onEnterBack: () => (lastIndex = -1),
    },
  });
  render();
}

function bonusScene(gsap: Gsap) {
  const section = q("[data-scene='bonus']");
  if (!section) return;
  const st = { trigger: section, start: "top bottom", end: "bottom top", scrub: 0.5 };
  const ghost = q("[data-layer='bonus-ghost']", section);
  const receipt = q("[data-layer='receipt']", section);
  if (ghost) gsap.fromTo(ghost, { yPercent: 30 }, { yPercent: -30, ease: "none", scrollTrigger: st });
  if (receipt) gsap.fromTo(receipt, { y: 120, rotate: 7 }, { y: -120, rotate: -3, ease: "none", scrollTrigger: st });
}

/** A ticket token rides the skill chain; it only turns signal-orange at the human merge. */
function mergeLineScene(gsap: Gsap) {
  const section = q("[data-scene='mergeline']");
  const stage = section && q(".mergeline__stage", section);
  const track = section && q("[data-layer='ml-track']", section);
  if (!section || !stage || !track) return;
  section.classList.add("is-scene");
  const ghost = q("[data-layer='ml-ghost']", section);
  const grid = q("[data-layer='ml-grid']", section);
  const token = q("[data-ml-token]", section);
  const label = q("[data-ml-token-label]", section);
  const progress = q("[data-ml-progress]", section);
  const stations = Array.from(track.querySelectorAll<HTMLElement>(":scope > li"));
  const labels = stations.map((s) => q(".station__label", s)?.textContent ?? "");

  let distance = 0;
  const measure = () => {
    const first = stations[0];
    const last = stations[stations.length - 1];
    distance = first && last ? Math.max(0, last.offsetLeft - first.offsetLeft) : 0;
  };
  measure();
  const setTrack = gsap.quickSetter(track, "x", "px");
  const setGhost = ghost && gsap.quickSetter(ghost, "x", "px");
  const setGrid = grid && gsap.quickSetter(grid, "x", "px");
  const setProgress = progress && gsap.quickSetter(progress, "scaleX");
  const setBob = token && gsap.quickSetter(token, "y", "px");
  let last = -1;
  const proxy = { p: 0 };
  const render = () => {
    const x = proxy.p * distance;
    setTrack(-x);
    if (setGhost) setGhost(-x * 0.35);
    if (setGrid) setGrid(-((x * 0.12) % 64));
    if (setProgress) setProgress(proxy.p);
    if (setBob) setBob(Math.sin(proxy.p * Math.PI * 2 * stations.length) * -8);
    const index = Math.min(stations.length - 1, Math.floor(proxy.p * stations.length));
    if (index !== last) {
      last = index;
      if (label) label.textContent = labels[index] ?? "";
      token?.classList.toggle("is-merged", index === stations.length - 1);
      stations.forEach((s, i) => s.classList.toggle("is-active", i === index));
    }
  };
  gsap.to(proxy, {
    p: 1,
    ease: "none",
    onUpdate: render,
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => `+=${distance * 1.2}`,
      pin: stage,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
    },
  });
  render();
}
