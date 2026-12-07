import { FACT_SLOT_COUNT, padSlot } from "@/game/fact-slots";

/**
 * The 12 fact slots shown before a run (and on the site Play section).
 * Locked slots never include fact text, so this is safe on the first-load page.
 */
export function LockedFactsPanel({ className }: { className?: string }) {
  return (
    <div className={className ? `game__list ${className}` : "game__list"} data-testid="facts-panel">
      <h3 className="pixel">{`Your facts · ${padSlot(0)} of ${padSlot(FACT_SLOT_COUNT)}`}</h3>
      <ol>
        {Array.from({ length: FACT_SLOT_COUNT }, (_, i) => (
          <li key={i} className="is-locked" aria-label="Locked">
            <span className="pixel game__list-n">{padSlot(i + 1)}</span>
            <span className="game__list-coin" aria-hidden="true" />
            <span className="game__list-text" aria-hidden="true" />
            <span className="pixel game__locked">Locked</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
