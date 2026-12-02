import { MotionToggle } from "@/components/MotionToggle";
import type { UiStrings } from "@/content/types";

/** Fixed game HUD. The level readout and XP bar are decorative (aria-hidden). */
export function Hud({ name, ui }: { name: string; ui: UiStrings }) {
  return (
    <header className="hud">
      <p className="hud__player pixel">
        <span className="hud__tag" aria-hidden="true">{ui.hudPlayer} · </span>
        <a href="#top">{name}</a>
      </p>
      <div className="hud__right">
        <span className="hud__level pixel" data-hud-level aria-hidden="true" />
        <span className="hud__xp" aria-hidden="true">
          <span className="hud__xp-fill" data-hud-xp />
        </span>
        <MotionToggle className="hud__motion" label={ui.motionLabel} />
        <a className="hud__contact pixel" href="#contact">
          {ui.hudContact}
        </a>
      </div>
    </header>
  );
}
