"use client";

import { shareIntents, type SharePayload } from "@/lib/share";

export function ShareIntents({ payload }: { payload: SharePayload }) {
  return (
    <p className="share-intents pixel">
      {shareIntents(payload).map((intent, i) => (
        <span key={intent.label}>
          {i > 0 ? <span aria-hidden="true"> · </span> : null}
          <a href={intent.href} target="_blank" rel="noopener noreferrer">
            {intent.label}
          </a>
        </span>
      ))}
    </p>
  );
}
