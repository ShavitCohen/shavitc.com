/**
 * Lets an overlay (the game) pause the page's smooth scrolling while it is open.
 * The state lives on <html data-scroll-locked> so the scenes can read it when
 * they start late, and a window event tells running scenes right away.
 */
export const SCROLL_LOCK_EVENT = "shavitc:scroll-lock";

export function isScrollLocked(): boolean {
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-scroll-locked");
}

export function setScrollLocked(locked: boolean) {
  if (typeof document === "undefined") return;
  if (locked) document.documentElement.setAttribute("data-scroll-locked", "");
  else document.documentElement.removeAttribute("data-scroll-locked");
  window.dispatchEvent(new CustomEvent(SCROLL_LOCK_EVENT, { detail: { locked } }));
}
