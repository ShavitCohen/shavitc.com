/** Shared "open the game overlay" signal. First-load safe: no fact text, no winners copy. */
export const OPEN_GAME_EVENT = "shavitc:open-game";

type OpenGameDetail = { button?: HTMLElement | null };

let pending = false;
let pendingButton: HTMLElement | null = null;

export function requestOpenGame(button?: HTMLElement | null) {
  pending = true;
  pendingButton = button ?? null;
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenGameDetail>(OPEN_GAME_EVENT, { detail: { button } }));
}

export function subscribeOpenGame(handler: (button?: HTMLElement | null) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onEvent = (event: Event) => {
    const button = (event as CustomEvent<OpenGameDetail>).detail?.button ?? pendingButton;
    pending = false;
    pendingButton = null;
    handler(button);
  };
  window.addEventListener(OPEN_GAME_EVENT, onEvent);
  if (pending) {
    const button = pendingButton;
    pending = false;
    pendingButton = null;
    handler(button);
  }
  return () => window.removeEventListener(OPEN_GAME_EVENT, onEvent);
}
