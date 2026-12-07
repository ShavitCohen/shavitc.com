import { FACT_SLOT_COUNT, padSlot } from "@/game/fact-slots";

/** Compact "already completed" status. Safe on first-load: no fact sentences. */
export function PlayCompleteStatus({
  testId,
  className,
}: {
  testId: string;
  className?: string;
}) {
  return (
    <p
      className={
        className ? `pixel play-complete ${className}` : "pixel play-complete"
      }
      data-testid={testId}
    >
      {`${padSlot(FACT_SLOT_COUNT)}/${padSlot(FACT_SLOT_COUNT)} · Completed`}
      <span className="play-complete__time" />
    </p>
  );
}
