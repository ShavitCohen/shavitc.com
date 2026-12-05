/**
 * Game facts, loaded only with the lazy GameOverlay chunk so the sentences
 * are not in the first-load HTML or JS. PlayLauncher must not import this.
 */
import rawGame from "../../content/game.json";
import { parseGameFacts } from "@/game/parse-game";

export const gameFacts = parseGameFacts(rawGame);
