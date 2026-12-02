/**
 * An 8×8 pixel "Player 1" with two walk frames. Each letter is a palette
 * slot (k outline, s skin, g shirt) coloured from theme.css.
 */
const FRAMES = [
  ["..kkkk..", ".kssss..", ".kskks..", "..ssss..", ".gggggg.", "s.gggg.s", "..k..k..", ".kk..kk."],
  ["..kkkk..", ".kssss..", ".kskks..", "..ssss..", ".gggggg.", "s.gggg.s", "..kk.k..", "...kk..."],
] as const;

const SLOT: Record<string, string> = { k: "outline", s: "skin", g: "shirt" };

export function PixelSprite() {
  return (
    <svg className="sprite" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {FRAMES.map((rows, frame) => (
        <g key={frame} className={`sprite__frame sprite__frame--${frame}`}>
          {rows.flatMap((row, y) =>
            [...row].map((cell, x) =>
              SLOT[cell] ? (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={`sprite__${SLOT[cell]}`} />
              ) : null,
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
