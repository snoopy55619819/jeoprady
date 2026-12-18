import { useId } from "react";
import { usePrefs } from "../game/prefs";
import { useReducedMotion } from "../lib/useReducedMotion";
import { FestiveLights } from "./FestiveLights";
import { Snowfall } from "./Snowfall";

function SnowBank() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-14 w-full"
      viewBox="0 0 1200 56"
      preserveAspectRatio="none"
    >
      <path
        d="M0 34 C120 22 220 30 330 26 C450 21 540 36 660 31 C780 26 880 16 1000 24 C1090 30 1150 26 1200 22 V56 H0 Z"
        fill="#eaf4ff"
        opacity="0.07"
      />
      <path
        d="M0 44 C90 38 190 46 300 41 C430 35 520 47 640 43 C760 39 860 33 980 40 C1080 45 1150 40 1200 38 V56 H0 Z"
        fill="#f4f9ff"
        opacity="0.11"
      />
    </svg>
  );
}

function Spotlight() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ background: "radial-gradient(ellipse 80% 70% at 50% 35%, transparent 55%, rgba(0, 0, 20, 0.35) 100%)" }}
    />
  );
}

export function ThemeEffects() {
  const theme = usePrefs((s) => s.theme);
  const effects = usePrefs((s) => s.effects);
  const reducedMotion = useReducedMotion();

  if (theme === "classic") return <Spotlight />;

  const animate = effects && !reducedMotion;
  return (
    <>
      {effects && <Snowfall animate={animate} />}
      <FestiveLights animate={animate} />
      <SnowBank />
    </>
  );
}

export function WinterHat({ className }: { className?: string }) {
  const id = useId();
  const red = `${id}-red`;
  const fur = `${id}-fur`;
  return (
    <svg aria-hidden="true" viewBox="0 0 64 56" className={className}>
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5b67" />
          <stop offset="0.55" stopColor="#e63946" />
          <stop offset="1" stopColor="#a3162a" />
        </linearGradient>
        <radialGradient id={fur} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6e8fb" />
        </radialGradient>
      </defs>
      <path
        d="M9 42 C12 25 22 10 39 7 C50 5 58 11 59 22 L53 25 C51 19 47 17 43 19 C38 22 41 32 55 42 Z"
        fill={`url(#${red})`}
      />
      <path
        d="M14 38 C18 26 26 15 37 11"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.25"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="4" y="37" width="56" height="13" rx="6.5" fill={`url(#${fur})`} />
      <circle cx="57" cy="25" r="6" fill={`url(#${fur})`} />
    </svg>
  );
}

export function Snowcap({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 200 22" preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dcebfb" />
        </linearGradient>
      </defs>
      <path
        d="M0 0 H200 V7 C195 9 192 13 187 12 C182 11 181 8 174 9 C166 10 163 15 156 14 C150 13 149 9 141 9 C134 9 132 12 126 12 C120 12 118 8 110 8 C101 8 99 17 92 17 C86 17 86 10 78 10 C70 10 67 13 60 12 C54 11 53 8 46 9 C39 10 38 16 31 15 C25 14 24 9 17 9 C10 9 7 12 0 10 Z"
        fill={`url(#${id})`}
      />
      <path
        d="M0 10 C7 12 10 9 17 9 C24 9 25 14 31 15 C38 16 39 10 46 9 C53 8 54 11 60 12 C67 13 70 10 78 10 C86 10 86 17 92 17 C99 17 101 8 110 8 C118 8 120 12 126 12 C132 12 134 9 141 9 C149 9 150 13 156 14 C163 15 166 10 174 9 C181 8 182 11 187 12 C192 13 195 9 200 7"
        fill="none"
        stroke="#9cc3ea"
        strokeOpacity="0.45"
        strokeWidth="0.8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
