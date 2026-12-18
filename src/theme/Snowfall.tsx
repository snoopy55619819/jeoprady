import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  z: number;
  r: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

const MAX_FLAKES = 120;
const SPRITE = 64;

function makeSprite(soft: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SPRITE;
  c.height = SPRITE;
  const g = c.getContext("2d");
  if (!g) return c;
  const h = SPRITE / 2;
  const grad = g.createRadialGradient(h, h, 0, h, h, h);
  if (soft) {
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.35, "rgba(235,245,255,0.45)");
    grad.addColorStop(1, "rgba(220,238,255,0)");
  } else {
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.7, "rgba(225,240,255,0.35)");
    grad.addColorStop(1, "rgba(220,238,255,0)");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, SPRITE, SPRITE);
  return c;
}

function spawn(w: number, h: number, anywhere: boolean): Flake {
  const z = Math.random() ** 1.6;
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -10 - Math.random() * 40,
    z,
    r: 1.2 + z * 3.4,
    speed: 14 + z * 46 + Math.random() * 8,
    sway: 6 + z * 18,
    swaySpeed: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + z * 0.55,
  };
}

export function Snowfall({ animate }: { animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;

    const sharp = makeSprite(false);
    const soft = makeSprite(true);
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let time = 0;

    const draw = () => {
      g.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const x = f.x + Math.sin(time * f.swaySpeed + f.phase) * f.sway;
        const size = f.r * (f.z < 0.35 ? 3.2 : 2.4);
        g.globalAlpha = animate ? f.alpha : f.alpha * 0.6;
        g.drawImage(f.z < 0.35 ? soft : sharp, x - size / 2, f.y - size / 2, size, size);
      }
      g.globalAlpha = 1;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.round((nw * nh) / 9000));
      if (w && h) {
        flakes = flakes.slice(0, count).map((f) => ({ ...f, x: (f.x / w) * nw, y: (f.y / h) * nh }));
      }
      while (flakes.length < count) flakes.push(spawn(nw, nh, true));
      w = nw;
      h = nh;
      if (!animate) draw();
    };

    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      time += dt;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt;
        f.x += (6 + f.z * 10) * dt;
        if (f.y - f.r * 3 > h || f.x - f.sway > w + 20) {
          flakes[i] = spawn(w, h, false);
        }
      }
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    window.addEventListener("resize", resize);
    if (animate) {
      document.addEventListener("visibilitychange", onVisibility);
      start();
    }

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [animate]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
