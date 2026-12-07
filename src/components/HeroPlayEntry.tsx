import { OpenGameButton } from "@/components/game/OpenGameButton";
import { FACT_SLOT_COUNT, padSlot } from "@/game/fact-slots";
import { gameGate } from "@/game/content";

/** Above-the-fold play entry in the hero. Hidden when the game itself is gated off. */
export function HeroPlayEntry() {
  if (!gameGate().render) return null;
  return (
    <div className="hero__play">
      <p className="pixel hero__play-count">{`${padSlot(0)}/${padSlot(FACT_SLOT_COUNT)} facts`}</p>
      <div className="hero__play-slots" aria-hidden="true">
        {Array.from({ length: FACT_SLOT_COUNT }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <OpenGameButton className="play__button play__button--primary pixel" data-testid="hero-play" />
    </div>
  );
}
