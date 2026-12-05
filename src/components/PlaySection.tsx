import { PlayLauncher } from "@/components/game/PlayLauncher";
import { gameGate, gameLevels } from "@/game/content";

/**
 * "World 3 · the arcade" Play section. Server component: decides whether the
 * game exists on this build at all (see src/game/gate.ts). On production builds
 * with the switch off (the default), it renders nothing, so neither the Play
 * section nor the fact sentences reach the production HTML. On preview and
 * local builds the section is shown by default, marked preview-only.
 *
 * Fact sentences are not passed as props: the overlay lazy-loads them in its
 * own chunk, so they stay out of the first-load HTML.
 */
export function PlaySection() {
  const gate = gameGate();
  if (!gate.render) return null;
  return <PlayLauncher levels={gameLevels} previewOnly={gate.previewOnly} />;
}
