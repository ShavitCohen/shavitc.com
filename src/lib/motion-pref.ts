/**
 * Motion preference. The visitor's own choice (the Motion button, stored in
 * localStorage) wins; otherwise the system `prefers-reduced-motion` setting
 * decides. Nothing else can switch motion off: a stray script error or a slow
 * hydration must never leave the page without its parallax.
 */
export const MOTION_KEY = "shavitc:motion";
export const MOTION_EVENT = "shavitc:motion";

export function motionAllowed(): boolean {
  try {
    const choice = localStorage.getItem(MOTION_KEY);
    if (choice === "on") return true;
    if (choice === "off") return false;
  } catch {
    // Storage can be blocked; fall through to the system setting.
  }
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setMotionChoice(on: boolean): void {
  try {
    localStorage.setItem(MOTION_KEY, on ? "on" : "off");
  } catch {
    // The choice then only lasts for this page view.
  }
  const html = document.documentElement;
  if (on) html.setAttribute("data-motion", "full");
  else html.removeAttribute("data-motion");
  window.dispatchEvent(new Event(MOTION_EVENT));
}
