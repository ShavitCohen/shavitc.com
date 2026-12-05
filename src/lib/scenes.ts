/**
 * Scroll scenes for the v2 "Levels" design. Loaded with dynamic imports so
 * GSAP, ScrollTrigger and Lenis never block first paint. Only transform and
 * opacity are animated. Colours stay in theme.css: scenes toggle classes and
 * opacity, they never set a colour.
 */
import { SCROLL_LOCK_EVENT, isScrollLocked } from "@/lib/scroll-lock";
import { LAYOUT_EVENT } from "@/lib/layout-event";

type Cleanup = () => void;

const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);

let SCRUB: number | boolean = true;
const setScrub = (value: number | boolean) => {
  SCRUB = value;
};

const LENIS_LERP = 0.2;

/** How far past one screen each pinned section scrolls, as a share of its horizontal travel. */
const LEVELS_PIN_RATIO = 1.1;
const MERGE_PIN_RATIO = 1.2;
const setPinExtra = (section: HTMLElement, px: number) => section.style.setProperty("--pin-extra", `${Math.round(px)}px`);

export async function startScenes(): Promise<Cleanup> {
  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("lenis"),
  ]);
  gsap.registerPlugin(ScrollTrigger);
  // The mobile URL bar showing or hiding resizes the window; that must not rebuild every pin mid-scroll.
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Lenis already smooths wheel scrolling, so scrubs follow it directly (a second 0.4–0.6 s catch-up on top
  // made the page feel floaty). Touch scrolling is native and runs on the compositor ahead of this
  // thread, so touch keeps a short catch-up to hide the one-frame lag.
  setScrub(matchMedia("(pointer: coarse)").matches ? 0.25 : true);

  // lerp 0.12 left a ~0.8 s glide after the wheel stopped, which reads as floaty and laggy. A higher lerp
  // keeps the smoothing but settles in about half the time. Touch stays native (syncTouch off).
  const lenis = new Lenis({ lerp: LENIS_LERP, anchors: true, syncTouch: false, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  // An overlay (the game) pauses smooth scrolling while it is open.
  const syncLock = () => (isScrollLocked() ? lenis.stop() : lenis.start());
  window.addEventListener(SCROLL_LOCK_EVENT, syncLock);
  syncLock();
  const raf = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const cleanups: Cleanup[] = [];
  const ctx = gsap.context(() => {
    heroScene(gsap);
    hudXp(gsap, ScrollTrigger);
    const stopLevels = levelsScene(gsap, lenis);
    if (stopLevels) cleanups.push(stopLevels);
    bonusScene(gsap);
    const stopMerge = mergeLineScene(gsap, lenis);
    if (stopMerge) cleanups.push(stopMerge);
  });
  document.documentElement.setAttribute("data-scenes", "on");
  ScrollTrigger.refresh();

  // Fonts and images that land after the scenes start change the heights the pins were measured with,
  // which makes the first scroll through a section jump. Re-measure once they are in (debounced).
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  const refreshSoon = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
  };
  void document.fonts?.ready.then(refreshSoon);
  window.addEventListener("load", refreshSoon);
  // Content inserted above the pinned sections after load (Player 1 mode) asks for a re-measure.
  window.addEventListener(LAYOUT_EVENT, refreshSoon);

  return () => {
    clearTimeout(refreshTimer);
    window.removeEventListener("load", refreshSoon);
    window.removeEventListener(LAYOUT_EVENT, refreshSoon);
    window.removeEventListener(SCROLL_LOCK_EVENT, syncLock);
    cleanups.forEach((stop) => stop());
    ctx.revert();
    gsap.ticker.remove(raf);
    lenis.destroy();
    document.documentElement.removeAttribute("data-scenes");
    document.querySelectorAll(".is-scene").forEach((el) => el.classList.remove("is-scene"));
    document.querySelectorAll(".levels--compact").forEach((el) => el.classList.remove("levels--compact"));
    document.querySelectorAll(".mergeline--compact").forEach((el) => el.classList.remove("mergeline--compact"));
    document.querySelectorAll<HTMLElement>("[data-scene]").forEach((el) => el.style.removeProperty("--pin-extra"));
  };
}

/**
 * A pinned stage is only worth it when its text fits the viewport. When it does
 * not (a short phone in landscape, a huge text size), the section keeps the
 * static layout, which shows everything without pinning.
 */
function stageFits(section: HTMLElement, stage: HTMLElement, headSel: string, belowHead: HTMLElement[], bottomLimit?: number): boolean {
  const head = q(headSel, section);
  const stageRect = stage.getBoundingClientRect();
  const headBottom = head ? head.getBoundingClientRect().bottom : stageRect.top;
  const tops = belowHead.map((el) => el.getBoundingClientRect().top);
  if (tops.some((top) => top < headBottom + 8)) return false;
  if (bottomLimit !== undefined) {
    const bottoms = belowHead.map((el) => el.getBoundingClientRect().bottom);
    if (bottoms.some((bottom) => bottom > stageRect.top + bottomLimit)) return false;
  }
  return true;
}

type Gsap = typeof import("gsap").gsap;
type LenisInstance = InstanceType<typeof import("lenis").default>;
type ST = typeof import("gsap/ScrollTrigger").ScrollTrigger;

/** Firewatch parallax: far layers move with the page more slowly than near ones. */
function heroScene(gsap: Gsap) {
  const hero = q("[data-scene='hero']");
  if (!hero) return;
  const st = { trigger: hero, start: "top top", end: "bottom top", scrub: SCRUB };
  const layer = (name: string) => q(`[data-layer='${name}']`, hero);

  // Scroll: each layer sinks behind the page at its own rate (share of the hero height) ...
  const lag: Record<string, number> = {
    sun: 0.72,
    name: 0.58,
    "ridge-1": 0.46,
    "ridge-2": 0.32,
    player: 0.26,
    "ridge-3": 0.14,
  };
  for (const [name, amount] of Object.entries(lag)) {
    const el = layer(name);
    if (el) gsap.to(el, { y: () => hero.offsetHeight * amount, ease: "none", scrollTrigger: st });
  }
  // ... and slides sideways, far ridges one way and near ridges the other, so the hills shear.
  const slide: Record<string, number> = { "ridge-1": -0.05, "ridge-2": 0.07, "ridge-3": -0.08, sun: 0.1 };
  for (const [name, amount] of Object.entries(slide)) {
    const el = layer(name);
    if (el) gsap.to(el, { x: () => window.innerWidth * amount, ease: "none", scrollTrigger: st });
  }
  // The two lines of the name pull apart; the portrait and the sun grow as they sink.
  const lines = q("[data-layer='name']", hero)?.querySelectorAll("span");
  if (lines && lines[0]) gsap.to(lines[0], { x: () => -window.innerWidth * 0.12, ease: "none", scrollTrigger: st });
  if (lines && lines[1]) gsap.to(lines[1], { x: () => window.innerWidth * 0.12, ease: "none", scrollTrigger: st });
  const player = layer("player");
  if (player) gsap.to(player, { scale: 1.18, transformOrigin: "50% 100%", ease: "none", scrollTrigger: st });
  const sun = layer("sun");
  if (sun) gsap.to(sun, { scale: 1.5, ease: "none", scrollTrigger: st });
  const dusk = layer("dusk");
  if (dusk) gsap.fromTo(dusk, { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: st });
  const start = q(".hero__start", hero);
  if (start) gsap.to(start, { opacity: 0, ease: "none", scrollTrigger: { ...st, end: "15% top" } });

  // On load: the scene builds itself (transforms only, so the headline stays the LCP) ...
  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  const rise = ["ridge-1", "ridge-2", "ridge-3"].map(layer).filter((el): el is HTMLElement => !!el);
  if (rise.length) intro.from(rise, { yPercent: 45, duration: 1.5, stagger: 0.14 }, 0);
  if (sun) intro.from(sun, { yPercent: 70, duration: 1.8 }, 0.1);
  if (lines && lines.length) intro.from(lines, { yPercent: 40, duration: 1.1, stagger: 0.12 }, 0.25);
  if (player) intro.from(player, { yPercent: 35, duration: 1.3 }, 0.5);

  // ... and keeps breathing: the ridges sway, the sun drifts and the portrait floats.
  const sway: Array<[string, number, number]> = [["ridge-1", 2.2, 9], ["ridge-2", -3, 7], ["ridge-3", 4, 5.5]];
  for (const [name, amount, seconds] of sway) {
    const el = layer(name);
    if (el) gsap.to(el, { xPercent: amount, duration: seconds, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }
  if (sun) gsap.to(sun, { xPercent: 8, duration: 12, ease: "sine.inOut", yoyo: true, repeat: -1 });
  if (player) gsap.to(player, { rotation: 2, transformOrigin: "50% 100%", duration: 4.5, ease: "sine.inOut", yoyo: true, repeat: -1 });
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

/** Make every card's body row as tall as the tallest one, so reserved grid rows line up. */
function syncLevelHeights(section: HTMLElement, items: HTMLElement[]) {
  section.style.removeProperty("--level-body-min");
  section.style.removeProperty("--level-flag-top");
  const bodies = items
    .map((item) => item.querySelector<HTMLElement>(":scope > .level__detail, :scope > .roots"))
    .filter((el): el is HTMLElement => !!el);
  const max = Math.max(0, ...bodies.map((el) => el.scrollHeight));
  if (max > 0) section.style.setProperty("--level-body-min", `${max}px`);
  const tag = items[0]?.querySelector<HTMLElement>(":scope > .level__tag");
  if (tag) section.style.setProperty("--level-flag-top", `${tag.offsetTop}px`);
}

function levelsScene(gsap: Gsap, lenis: LenisInstance): Cleanup | undefined {
  const section = q("[data-scene='levels']");
  const stage = section && q(".levels__stage", section);
  const track = section && q("[data-layer='track']", section);
  if (!section || !stage || !track) return;
  section.classList.add("is-scene");
  const items = Array.from(track.querySelectorAll<HTMLElement>(":scope > li"));
  const levelTags = Array.from(track.querySelectorAll<HTMLElement>(".level__tag, .level__org"));
  syncLevelHeights(section, items);
  if (!stageFits(section, stage, ".levels__head", levelTags)) {
    // Short viewport: try the compact sizing (smaller marks and text) before giving up the pin.
    section.classList.add("levels--compact");
    syncLevelHeights(section, items);
    if (!stageFits(section, stage, ".levels__head", levelTags)) {
      section.classList.remove("levels--compact", "is-scene");
      section.style.removeProperty("--level-body-min");
      section.style.removeProperty("--level-flag-top");
      return;
    }
  }

  const skyline = q("[data-layer='skyline']", section);
  const hills = q("[data-layer='hills']", section);
  const ground = q("[data-layer='ground']", section);
  const sprite = q(".sprite", section);
  const year = q("[data-levels-year]", section);
  const hudLevel = q("[data-hud-level]");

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
    syncLevelHeights(section, items);
    setPinExtra(section, distance * LEVELS_PIN_RATIO);
  };
  measure();

  let lastIndex = -1;
  let lastFrame = -1;
  const proxy = { p: 0 };
  // Filled in below once the ScrollTrigger exists; render() calls it on every level change.
  let onIndex: (index: number) => void = () => {};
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
      onIndex(index);
    }
  };

  const tween = gsap.to(proxy, {
    p: 1,
    ease: "none",
    onUpdate: render,
    scrollTrigger: {
      trigger: section,
      // The stage is held by CSS position: sticky inside a section that is one screen plus
      // --pin-extra tall, so it stays put on the compositor with no JS pin to engage late.
      start: "top top",
      end: "bottom bottom",
      scrub: SCRUB,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
      onLeave: () => hudLevel && (hudLevel.textContent = ""),
      onLeaveBack: () => hudLevel && (hudLevel.textContent = ""),
      onEnter: () => (lastIndex = -1),
      onEnterBack: () => (lastIndex = -1),
    },
  });
  const st = tween.scrollTrigger;
  const stopControls = st
    ? trackControls({
        lenis,
        section,
        stage,
        items,
        st,
        setOnIndex: (fn) => (onIndex = fn),
        prev: q<HTMLButtonElement>("[data-levels-prev]", section),
        next: q<HTMLButtonElement>("[data-levels-next]", section),
        status: q("[data-levels-status]", section),
        labelFor: (index) => items[index]?.dataset.levelTag?.split(" · ")[0] ?? "",
      })
    : undefined;
  render();
  if (lastIndex >= 0) onIndex(lastIndex); // render() already ran once inside the tween, before the controls existed
  return () => {
    stopControls?.();
    section.style.removeProperty("--level-body-min");
    section.style.removeProperty("--level-flag-top");
    section.style.removeProperty("--pin-extra");
  };
}

type TrackControlsArgs = {
  lenis: LenisInstance;
  section: HTMLElement;
  stage: HTMLElement;
  items: HTMLElement[];
  st: NonNullable<ReturnType<typeof import("gsap").gsap.to>["scrollTrigger"]>;
  setOnIndex: (fn: (index: number) => void) => void;
  prev: HTMLButtonElement | null;
  next: HTMLButtonElement | null;
  status: HTMLElement | null;
  labelFor: (index: number) => string;
};

const SWIPE_LOCK_PX = 10; // movement before the gesture picks an axis
const SWIPE_MIN_PX = 48; // horizontal distance that counts as a swipe
const SWIPE_FLICK_PX = 24; // a shorter drag still counts when it is quick ...
const SWIPE_FLICK_MS = 260; // ... this quick
const SWIPE_SETTLE_MS = 60; // pause between the end of a swipe and the scroll it triggers
const SETTLE_MS = 140; // idle time after scrolling stops before the levels snap
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Horizontal swipe, prev/next buttons and snapping, all of which just move the
 * page scroll: the ScrollTrigger above stays the only thing that moves the
 * track, so vertical scrolling and these controls can never disagree.
 *
 * Vertical scrolling is never taken over: a touch only becomes a swipe once it
 * has moved horizontally further than vertically, and the stage declares
 * `touch-action: pan-y` so the browser keeps handling vertical pans itself.
 */
function trackControls({ lenis, section, stage, items, st, setOnIndex, prev, next, status, labelFor }: TrackControlsArgs): Cleanup {
  const last = items.length - 1;
  const abort = new AbortController();
  const { signal } = abort;

  const scrollFor = (index: number) => st.start + (Math.min(last, Math.max(0, index)) / last) * (st.end - st.start);
  const indexAt = (y: number) => {
    const span = st.end - st.start;
    const p = span > 0 ? Math.min(1, Math.max(0, (y - st.start) / span)) : 0;
    return Math.round(p * last);
  };
  const narrow = () => matchMedia("(pointer: coarse), (max-width: 760px)").matches;
  // The ScrollTrigger reports inactive at the exact start of the pin, so test the scroll range instead.
  const pinned = () => window.scrollY >= st.start - 1 && window.scrollY <= st.end + 1;

  // The level a click or swipe moves from: where an animation in flight is heading, else where the page is.
  let heading: number | null = null;
  let snapping = false;
  const base = () => heading ?? indexAt(window.scrollY);

  const markUsed = () => section.classList.add("has-used-controls");
  // Touch scrolling is native, so Lenis can hold a stale position; re-sync it before each animated move.
  const syncLenis = () => lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  const goTo = (index: number) => {
    const to = Math.min(last, Math.max(0, index));
    if (to === base() && Math.abs(window.scrollY - scrollFor(to)) < 2) return;
    markUsed();
    heading = to;
    snapping = true;
    syncLenis();
    lenis.scrollTo(scrollFor(to), {
      duration: 0.55,
      easing: easeOut,
      force: true,
      lock: false,
      onComplete: () => {
        heading = null;
        snapping = false;
      },
    });
  };
  const stopMotion = () => {
    if (!snapping) return;
    snapping = false;
    heading = null;
    syncLenis();
  };

  let shown = -1;
  setOnIndex((index) => {
    if (status) status.textContent = labelFor(index);
    prev?.setAttribute("aria-disabled", String(index <= 0));
    next?.setAttribute("aria-disabled", String(index >= last));
    if (shown !== -1 && index !== shown) markUsed(); // the hint fades once the visitor has moved a level
    shown = index;
  });

  const press = (delta: number) => () => {
    if (!pinned()) return;
    goTo(base() + delta);
  };
  prev?.addEventListener("click", press(-1), { signal });
  next?.addEventListener("click", press(1), { signal });

  // Swipe: only horizontal-dominant touches count; everything else is left to the browser.
  let gesture: { id: number; x: number; y: number; t: number; axis: "x" | "y" | null; dx: number } | null = null;
  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse" || !event.isPrimary || !pinned()) return;
      stopMotion();
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, axis: null, dx: 0 };
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (event) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      gesture.dx = dx;
      if (gesture.axis === null && Math.hypot(dx, dy) >= SWIPE_LOCK_PX) {
        gesture.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
    },
    { signal },
  );
  const finish = (event: PointerEvent, cancelled: boolean) => {
    const g = gesture;
    if (!g || event.pointerId !== g.id) return;
    gesture = null;
    if (cancelled || g.axis !== "x") return;
    const dx = event.clientX - g.x;
    const quick = event.timeStamp - g.t <= SWIPE_FLICK_MS && Math.abs(dx) >= SWIPE_FLICK_PX;
    if (Math.abs(dx) < SWIPE_MIN_PX && !quick) return;
    const delta = dx < 0 ? 1 : -1; // swipe left = next level, like the track moving left
    // Start after the browser's own touchend work (Lenis resets itself there), not inside pointerup.
    setTimeout(() => goTo(base() + delta), SWIPE_SETTLE_MS);
  };
  stage.addEventListener("pointerup", (event) => finish(event, false), { signal });
  stage.addEventListener("pointercancel", (event) => finish(event, true), { signal });

  // Snap: on touch screens, settle on the nearest level once scrolling stops, so a level is never left half off-screen.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let touching = false;
  const settle = () => {
    if (touching || snapping || !narrow() || !pinned()) return;
    const target = scrollFor(indexAt(window.scrollY));
    if (Math.abs(window.scrollY - target) < 2) return;
    snapping = true;
    syncLenis();
    lenis.scrollTo(target, {
      duration: 0.4,
      easing: easeOut,
      force: true,
      lock: false,
      onComplete: () => {
        snapping = false;
      },
    });
  };
  const queueSettle = () => {
    clearTimeout(timer);
    timer = setTimeout(settle, SETTLE_MS);
  };
  window.addEventListener("scroll", queueSettle, { passive: true, signal });
  window.addEventListener(
    "touchstart",
    () => {
      touching = true;
      stopMotion();
    },
    { passive: true, signal },
  );
  const release = () => {
    touching = false;
    queueSettle();
  };
  window.addEventListener("touchend", release, { passive: true, signal });
  window.addEventListener("touchcancel", release, { passive: true, signal });

  return () => {
    abort.abort();
    clearTimeout(timer);
    section.classList.remove("has-used-controls");
  };
}

function bonusScene(gsap: Gsap) {
  const section = q("[data-scene='bonus']");
  if (!section) return;
  const st = { trigger: section, start: "top bottom", end: "bottom top", scrub: SCRUB };
  const ghost = q("[data-layer='bonus-ghost']", section);
  const stack = q("[data-layer='stack']", section);
  if (ghost) gsap.fromTo(ghost, { yPercent: 30 }, { yPercent: -30, ease: "none", scrollTrigger: st });
  if (stack) gsap.fromTo(stack, { y: 60 }, { y: -60, ease: "none", scrollTrigger: st });
  section.querySelectorAll<HTMLElement>(".decision, .stack__row").forEach((card, i) => {
    gsap.from(card, {
      y: 70,
      rotate: i % 2 ? 1.5 : -1.5,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: card, start: "top 92%", toggleActions: "play none none none" },
    });
  });
}

/** A ticket token rides the skill chain; it only turns signal-orange at the human merge. */
function mergeLineFits(section: HTMLElement, stage: HTMLElement, track: HTMLElement): boolean {
  const stationText = Array.from(track.querySelectorAll<HTMLElement>(".station__label, .station__detail"));
  const tokenEl = q("[data-ml-token]", section);
  return (
    stageFits(section, stage, ".mergeline__head", tokenEl ? [tokenEl] : []) &&
    stageFits(section, stage, ".mergeline__head", stationText, stage.clientHeight - 48)
  );
}

function mergeLineScene(gsap: Gsap, lenis: LenisInstance): Cleanup | undefined {
  const section = q("[data-scene='mergeline']");
  const stage = section && q(".mergeline__stage", section);
  const track = section && q("[data-layer='ml-track']", section);
  if (!section || !stage || !track) return;
  section.classList.add("is-scene");
  if (!mergeLineFits(section, stage, track)) {
    // Short viewport: try the compact sizing before giving up the pin.
    section.classList.add("mergeline--compact");
    if (!mergeLineFits(section, stage, track)) {
      section.classList.remove("mergeline--compact", "is-scene");
      return;
    }
  }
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
    setPinExtra(section, distance * MERGE_PIN_RATIO);
  };
  measure();
  const setTrack = gsap.quickSetter(track, "x", "px");
  const setGhost = ghost && gsap.quickSetter(ghost, "x", "px");
  const setGrid = grid && gsap.quickSetter(grid, "x", "px");
  const setProgress = progress && gsap.quickSetter(progress, "scaleX");
  const setBob = token && gsap.quickSetter(token, "y", "px");
  const setTravel = token && gsap.quickSetter(token, "x", "px");
  let last = -1;
  const proxy = { p: 0 };
  let onIndex: (index: number) => void = () => {};
  const render = () => {
    const x = proxy.p * distance;
    setTrack(-x);
    if (setGhost) setGhost(-x * 0.35);
    if (setGrid) setGrid(-((x * 0.12) % 64));
    if (setProgress) setProgress(proxy.p);
    if (setBob) setBob(Math.sin(proxy.p * Math.PI * 2 * stations.length) * -8);
    // The ticket travels along the line while the stations stream past it.
    if (setTravel) setTravel(proxy.p * Math.max(0, stage.clientWidth * 0.5 - 160));
    // Same mapping as the career levels: snap points are evenly spaced across the pin.
    const index = Math.min(stations.length - 1, Math.max(0, Math.round(proxy.p * (stations.length - 1))));
    if (index !== last) {
      last = index;
      if (label) label.textContent = labels[index] ?? "";
      token?.classList.toggle("is-merged", index === stations.length - 1);
      stations.forEach((s, i) => s.classList.toggle("is-active", i === index));
      onIndex(index);
    }
  };
  const tween = gsap.to(proxy, {
    p: 1,
    ease: "none",
    onUpdate: render,
    scrollTrigger: {
      trigger: q(".mergeline__pin", section) ?? section,
      start: "top top",
      end: "bottom bottom", // the stage is CSS-sticky inside a wrapper one screen + --pin-extra tall
      scrub: SCRUB,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
    },
  });
  const st = tween.scrollTrigger;
  const stopControls = st
    ? trackControls({
        lenis,
        section,
        stage,
        items: stations,
        st,
        setOnIndex: (fn) => (onIndex = fn),
        prev: q<HTMLButtonElement>("[data-ml-prev]", section),
        next: q<HTMLButtonElement>("[data-ml-next]", section),
        status: q("[data-ml-status]", section),
        labelFor: (index) => {
          const n = String(index + 1).padStart(2, "0");
          const name = labels[index] ?? "";
          return name ? `${n} · ${name}` : n;
        },
      })
    : undefined;
  render();
  if (last >= 0) onIndex(last);
  return stopControls;
}
