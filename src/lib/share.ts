/**
 * Share payloads for the game and the Player 1 winners card.
 * Keep this out of the first-load page graph: only lazy game/winner chunks import it.
 */
export const SITE_URL = "https://www.shavitc.com";

/** Harmless tracking param: the site only reads ?game=1, so this always lands on the homepage. */
export const SHARE_URL = `${SITE_URL}/?ref=game`;

export const SHARE_COPIED = "Link copied";

export type SharePayload = {
  title: string;
  text: string;
  url: string;
};

export function winnerSharePayload(timeLabel: string): SharePayload {
  const url = SHARE_URL;
  return {
    title: "Player 1 · shavitc.com",
    text: `I completed the game on Shavit Cohen's site in ${timeLabel}. Can you beat my time? ${url}`,
    url,
  };
}

export function runSharePayload(collected: number, total: number): SharePayload {
  const url = SHARE_URL;
  return {
    title: "Player 1 Run · shavitc.com",
    text: `I collected ${collected} of ${total} facts about Shavit Cohen. Can you beat me? ${url}`,
    url,
  };
}

/** End-screen share: the completed-game line is only for a 12/12 run. */
export function endScreenSharePayload(args: {
  completed: boolean;
  collected: number;
  total: number;
  timeLabel: string;
}): SharePayload {
  return args.completed ? winnerSharePayload(args.timeLabel) : runSharePayload(args.collected, args.total);
}

export function shareClipboard(payload: SharePayload): string {
  return payload.text;
}

export function shareIntents(payload: SharePayload): { label: string; href: string }[] {
  const text = encodeURIComponent(payload.text);
  const url = encodeURIComponent(payload.url);
  return [
    { label: "X", href: `https://x.com/intent/tweet?text=${text}&url=${url}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${text}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
  ];
}

function isAbort(err: unknown): boolean {
  return !!err && typeof err === "object" && "name" in err && (err as { name: string }).name === "AbortError";
}

/**
 * Prefer the system share sheet (image + text + URL when possible).
 * If that is unavailable or fails (other than a user cancel), copy text+URL to the clipboard.
 */
export async function shareOrCopy(payload: SharePayload, file?: File): Promise<"shared" | "copied" | "cancelled"> {
  const data: ShareData = { title: payload.title, text: payload.text, url: payload.url };
  try {
    if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ ...data, files: [file] });
        return "shared";
      } catch (err) {
        if (isAbort(err)) return "cancelled";
        // Some browsers reject files together with a url field; text already contains the link.
        try {
          await navigator.share({ title: payload.title, text: payload.text, files: [file] });
          return "shared";
        } catch (err2) {
          if (isAbort(err2)) return "cancelled";
        }
      }
    }
    if (typeof navigator.share === "function") {
      await navigator.share(data);
      return "shared";
    }
  } catch (err) {
    if (isAbort(err)) return "cancelled";
  }
  await navigator.clipboard.writeText(shareClipboard(payload));
  return "copied";
}
