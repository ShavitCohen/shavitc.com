/** Player 1 Run: shared types for game content and state. */

export type GameMedia =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster: string; alt: string };

export type GameFact = {
  id: string;
  /** Full sentence, shown on the end screen and in the collected-facts list. */
  text: string;
  /** Optional shorter line for the in-game pickup toast. Falls back to text. */
  toast?: string;
  /** True while the text is a stand-in. The game never ships to production with placeholders. */
  placeholder: boolean;
  media?: GameMedia;
};

export type GameLogo = {
  src: string;
  width: number;
  height: number;
};

export type GameLevel = {
  /** Site level number (Level 01 = oldest job). */
  level: number;
  id: string;
  org: string;
  tag: string;
  /** Official mark URL, if one exists. Loaded lazily when the game starts. */
  logo?: GameLogo;
};

export type GameContent = {
  facts: GameFact[];
  levels: GameLevel[];
};
