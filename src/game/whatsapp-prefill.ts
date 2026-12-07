/**
 * The completed-game WhatsApp greeting is only for a run that collected 12/12.
 * A crash, quit, pause, partial score, URL param, or a saved win from an earlier
 * visit must not switch the end-screen or site links to that prefill.
 */
export function endScreenWhatsAppHref(args: {
  completed: boolean;
  siteHref: string;
  winnerHref: string;
}): string {
  return args.completed ? args.winnerHref : args.siteHref;
}
