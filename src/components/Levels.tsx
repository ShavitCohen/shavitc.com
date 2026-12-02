import { OrgLogo } from "@/components/OrgLogo";
import { PixelSprite } from "@/components/PixelSprite";
import { formatLevel, formatYears } from "@/content/format-ui";
import type { CareerBranch, CareerRoot, UiStrings } from "@/content/types";

type Level = CareerBranch & { level: number };

const HILL_PERIOD = 1800;

/** Rolling hills drawn twice so the layer can wrap seamlessly. */
function hillPath(): string {
  let d = "M0 160 ";
  for (let x = 0; x < HILL_PERIOD * 2; x += 180) {
    const k = (x / 180) % 10;
    d += `Q${x + 90} ${40 + (k % 3) * 30} ${x + 180} ${100 + (k % 2) * 20} `;
  }
  return `${d}V160 H0Z`;
}

const SKYLINE_PERIOD = 2200;
/** Deterministic tower heights (no randomness, so SSR and hydration match). */
const TOWERS = Array.from({ length: 44 }, (_, i) => ({
  x: (i % 22) * 100 + (i >= 22 ? SKYLINE_PERIOD : 0),
  h: 40 + ((i * 7) % 9) * 16,
  w: 36 + (i % 3) * 14,
}));

function tagFor(branch: Level, ui: UiStrings): string {
  const parts = [formatLevel(branch.level)];
  const years = formatYears(branch.years);
  if (branch.current) parts.push(ui.nowLabel);
  else if (years) parts.push(years);
  if (branch.viaTikal) parts.push(ui.viaTikalLabel);
  return parts.join(" · ");
}

export function Levels({
  levels,
  roots,
  ui,
  heading,
}: {
  levels: Level[];
  roots: CareerRoot[];
  ui: UiStrings;
  heading: string;
}) {
  return (
    <section className="levels" aria-labelledby="levels-title" data-scene="levels">
      <div className="levels__stage">
        <div className="levels__head">
          <p className="levels__kicker pixel">{ui.levelsKicker}</p>
          <h2 id="levels-title" className="levels__title">
            {heading}
          </h2>
        </div>
        <span className="levels__year ghost" data-levels-year data-ghost="" aria-hidden="true" />
        <svg
          className="levels__skyline"
          data-layer="skyline"
          viewBox={`0 0 ${SKYLINE_PERIOD * 2} 200`}
          preserveAspectRatio="xMinYMax meet"
          aria-hidden="true"
          focusable="false"
        >
          {TOWERS.map((t) => (
            <rect key={t.x} x={t.x} y={200 - t.h} width={t.w} height={t.h} className="levels__tower" />
          ))}
        </svg>
        <svg
          className="levels__hills"
          data-layer="hills"
          viewBox={`0 0 ${HILL_PERIOD * 2} 160`}
          preserveAspectRatio="xMinYMax meet"
          aria-hidden="true"
          focusable="false"
        >
          <path d={hillPath()} className="levels__hill" />
        </svg>
        <div className="levels__ground" data-layer="ground" aria-hidden="true" />
        <ol className="levels__track" data-layer="track">
          {levels.map((branch) => (
            <li key={branch.id} className={`level${branch.current ? " level--now" : ""}`} data-level-org={branch.org} data-level-tag={tagFor(branch, ui)}>
              <span className="level__flag" aria-hidden="true" />
              <p className="level__tag">{tagFor(branch, ui)}</p>
              <h3 className="level__org">
                <OrgLogo branch={branch} />
              </h3>
              <p className="level__role">{branch.role}</p>
              {branch.detail ? <p className="level__detail">{branch.detail}</p> : null}
            </li>
          ))}
          <li className="level level--origins">
            <span className="level__flag" aria-hidden="true" />
            <p className="level__tag">{ui.originsLabel}</p>
            <ul className="roots">
              {roots.map((root) => (
                <li key={root.id} className="roots__item">
                  {root.label}
                </li>
              ))}
            </ul>
          </li>
        </ol>
        <div className="levels__player" data-layer="sprite" aria-hidden="true">
          <PixelSprite />
        </div>
        {/* Shown only when the pinned scene runs on a narrow screen (see globals.css). */}
        <p className="levels__hint pixel" data-levels-hint aria-hidden="true">
          <span aria-hidden="true">←</span> {ui.levelsSwipeHint} <span aria-hidden="true">→</span>
        </p>
        <div className="levels__nav" role="group" aria-label={ui.levelsNavLabel}>
          <button type="button" className="levels__step" data-levels-prev aria-label={ui.levelsPrevLabel}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" />
            </svg>
          </button>
          <span className="levels__status pixel" data-levels-status aria-live="polite" />
          <button type="button" className="levels__step" data-levels-next aria-label={ui.levelsNextLabel}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
