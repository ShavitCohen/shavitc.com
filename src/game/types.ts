/** Player 1 Run: shared types for game content and state. */

export type GameMedia =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster: string; alt: string };

export type GameFact = {
  id: string;
  text: string;
  /** True while the text is a stand-in. The game never ships to production with placeholders. */
  placeholder: boolean;
  media?: GameMedia;
};

export type GameLevel = {
  /** Site level number (Level 01 = oldest job). */
  level: number;
  id: string;
  org: string;
  tag: string;
};

export type GameContent = {
  facts: GameFact[];
  levels: GameLevel[];
};
