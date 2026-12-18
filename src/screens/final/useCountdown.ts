import { useCallback, useEffect, useRef, useState } from "react";
import { playSound } from "../../lib/sound";

export function useCountdown(seconds: number) {
  const [left, setLeft] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const stop = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);

  const start = useCallback(() => {
    stop();
    const end = Date.now() + seconds * 1000;
    let last = seconds;
    setLeft(seconds);
    playSound("final");
    timer.current = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (next === last) return;
      last = next;
      setLeft(next);
      if (next > 0 && next <= 5) playSound("tick");
      if (next === 0) stop();
    }, 100);
  }, [seconds, stop]);

  useEffect(() => stop, [stop]);

  return { left, start };
}
