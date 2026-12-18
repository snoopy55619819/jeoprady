import { useEffect, useRef } from "react";
import { usePrefs } from "../game/prefs";
import { useReducedMotion } from "../lib/useReducedMotion";

const DURATION = 4000;
const FADE = 1200;
const COUNT = 180;
const GRAVITY = 0.32;
const DRAG = 0.985;
const FRAME = 1000 / 60;
const MAX_STEP = 50;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  w: number;
  h: number;
  color: string;
}

function themeColors(): string[] {
  const style = getComputedStyle(document.documentElement);
  const colors = ["--accent", "--festive", "--good", "--ink"]
    .map((name) => style.getPropertyValue(name).trim())
    .filter(Boolean);
  return colors.length ? colors : ["#ffcc33", "#ffffff"];
}

function burst(width: number, height: number, colors: string[]): Piece[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const fromLeft = i % 2 === 0;
    const angle = (fromLeft ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.7;
    const speed = 14 + Math.random() * 12;
    return {
      x: fromLeft ? 0 : width,
      y: height * 0.85,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      color: colors[i % colors.length],
    };
  });
}

export function Confetti() {
  const effects = usePrefs((s) => s.effects);
  const reducedMotion = useReducedMotion();
  const enabled = effects && !reducedMotion;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const ratio = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const pieces = burst(window.innerWidth, window.innerHeight, themeColors());
    const startedAt = performance.now();
    let last = startedAt;
    let frame = 0;

    const draw = (now: number) => {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (elapsed >= DURATION) return;
      const step = Math.min(now - last, MAX_STEP) / FRAME;
      const drag = DRAG ** step;
      last = now;
      ctx.globalAlpha = Math.min(1, (DURATION - elapsed) / FADE);
      for (const p of pieces) {
        p.vx *= drag;
        p.vy = p.vy * drag + GRAVITY * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.angle += p.spin * step;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, Math.cos(p.angle * 2));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
