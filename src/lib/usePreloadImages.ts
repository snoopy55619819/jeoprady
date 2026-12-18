import { useEffect, useMemo, useState } from "react";
import type { Game, Media } from "../game/types";

const cache = new Map<string, Promise<boolean>>();

function preload(url: string): Promise<boolean> {
  let pending = cache.get(url);
  if (!pending) {
    pending = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => {
        cache.delete(url);
        resolve(false);
      };
      img.src = url;
    });
    cache.set(url, pending);
  }
  return pending;
}

function gameImageUrls(game: Game): string[] {
  const media = [
    ...game.rounds.flatMap((r) => r.categories.flatMap((c) => c.clues.map((q) => q.media))),
    game.final.media,
  ];
  const images = media.filter((m): m is Media => m?.kind === "image");
  return [...new Set(images.map((m) => m.url))];
}

export function usePreloadImages(game: Game) {
  const urls = useMemo(() => gameImageUrls(game), [game]);
  const [settled, setSettled] = useState<{ urls: string[]; loaded: number; failed: string[] }>({
    urls,
    loaded: 0,
    failed: [],
  });

  useEffect(() => {
    let cancelled = false;
    setSettled({ urls, loaded: 0, failed: [] });
    for (const url of urls) {
      void preload(url).then((ok) => {
        if (cancelled) return;
        setSettled((s) =>
          s.urls !== urls ? s : ok ? { ...s, loaded: s.loaded + 1 } : { ...s, failed: [...s.failed, url] },
        );
      });
    }
    return () => {
      cancelled = true;
    };
  }, [urls]);

  return { total: urls.length, loaded: settled.loaded, failed: settled.failed };
}
