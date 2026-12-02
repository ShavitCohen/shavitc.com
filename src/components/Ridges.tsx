/** Hero ridges, far (1) to near (4). Fills come from theme.css via classes. */
const RIDGES = [
  {
    depth: 1,
    viewBox: "0 0 1600 600",
    d: "M0 330 L160 230 L310 300 L470 170 L640 280 L800 200 L980 290 L1130 160 L1300 270 L1460 210 L1600 260 V600 H0Z",
  },
  {
    depth: 2,
    viewBox: "0 0 1600 500",
    d: "M0 300 C200 200 340 260 520 210 S880 120 1060 230 S1400 180 1600 240 V500 H0Z",
  },
  {
    depth: 3,
    viewBox: "0 0 1600 420",
    d: "M0 260 L120 200 L240 250 L380 150 L520 240 L700 190 L860 260 L1020 170 L1180 250 L1340 200 L1480 250 L1600 210 V420 H0Z",
  },
  {
    depth: 4,
    viewBox: "0 0 1600 300",
    d: "M0 180 C260 120 420 210 700 150 S1180 80 1600 160 V300 H0Z",
  },
] as const;

export function Ridge({ depth }: { depth: 1 | 2 | 3 | 4 }) {
  const ridge = RIDGES[depth - 1];
  return (
    <div className={`ridge ridge--${depth}`} data-layer={`ridge-${depth}`} aria-hidden="true">
      <svg viewBox={ridge.viewBox} preserveAspectRatio="none" focusable="false">
        <path className={`ridge__shape ridge__shape--${depth}`} d={ridge.d} />
      </svg>
    </div>
  );
}
