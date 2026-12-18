import type { CSSProperties } from "react";

const COLORS = ["#ff4d5e", "#ffd166", "#3ddc84", "#8fd8ff"];
const CELLS = 48;
const CELL = 72;

const bulbs = Array.from({ length: CELLS }, (_, i) => ({
  color: COLORS[i % COLORS.length],
  delay: `${((i * 7) % 11) * -0.37}s`,
  duration: `${2.6 + ((i * 5) % 7) * 0.35}s`,
  tilt: `${((i * 3) % 5) * 4 - 8}deg`,
}));

export function FestiveLights({ animate }: { animate: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="winter-lights pointer-events-none fixed inset-x-0 top-0 z-0 flex h-10 overflow-hidden"
      data-animate={animate || undefined}
    >
      {bulbs.map((b, i) => (
        <div key={i} className="relative h-10 shrink-0" style={{ width: CELL }}>
          <svg width={CELL} height="18" viewBox={`0 0 ${CELL} 18`} className="absolute top-0 left-0">
            <path d={`M0 2 Q${CELL / 2} 22 ${CELL} 2`} fill="none" stroke="#173322" strokeWidth="1.6" />
          </svg>
          <span
            className="winter-bulb"
            style={
              {
                "--bulb": b.color,
                "--tilt": b.tilt,
                "--delay": b.delay,
                "--dur": b.duration,
              } as CSSProperties
            }
          />
        </div>
      ))}
    </div>
  );
}
