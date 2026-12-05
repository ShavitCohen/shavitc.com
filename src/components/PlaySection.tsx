import { PlayLauncher } from "@/components/game/PlayLauncher";
import { gameContent, gameGate } from "@/game/content";

/**
 * "World 3 · the arcade" Play section. Server component: decides whether the
 * game exists on this build at all (see src/game/gate.ts). On production builds
 * with the switch off (the default), or while facts are placeholders, it renders
 * nothing, so no placeholder text reaches the production HTML. On preview and
 * local builds the section is shown by default, marked preview-only.
 */
export function PlaySection() {
  const gate = gameGate();
  if (!gate.render) return null;
  return <PlayLauncher content={gameContent} previewOnly={gate.previewOnly} />;
}
