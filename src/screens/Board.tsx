import { usePrefs } from "../game/prefs";
import { boardRows, clueKey, cluesLeft, finalComplete, formatMoney } from "../game/rules";
import { useGame, useSession } from "../game/store";
import type { RoundIndex } from "../game/types";
import { playSound } from "../lib/sound";
import { usePreloadImages } from "../lib/usePreloadImages";
import { Snowcap } from "../theme/ThemeEffects";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

function NextStep({ round }: { round: RoundIndex }) {
  const { game } = useSession();
  const { setRound, goToFinal, finish } = useGame.getState();
  if (round === 0) {
    return (
      <Button variant="primary" size="lg" onClick={() => setRound(1)}>
        On to {game.rounds[1].name} <Icon name="arrowRight" className="size-4" />
      </Button>
    );
  }
  return finalComplete(game.final) ? (
    <Button variant="primary" size="lg" onClick={goToFinal}>
      Final Jeopardy <Icon name="arrowRight" className="size-4" />
    </Button>
  ) : (
    <Button variant="primary" size="lg" onClick={finish}>
      See results <Icon name="arrowRight" className="size-4" />
    </Button>
  );
}

export function Board() {
  const { game, round, answered } = useSession();
  const openClue = useGame((s) => s.openClue);
  const winter = usePrefs((s) => s.theme === "winter");
  usePreloadImages(game);
  const { categories } = game.rounds[round];
  const rows = boardRows(game, round);
  const done = new Set(answered);
  const left = cluesLeft(game, round, answered);

  if (categories.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-muted">{game.rounds[round].name} has no clues.</p>
        <NextStep round={round} />
      </div>
    );
  }

  return (
    <div key={round} className="relative flex min-h-0 flex-1 flex-col px-3 pb-3 sm:px-6">
      <div
        className="mx-auto grid h-full min-h-0 w-full max-w-7xl flex-1 gap-1.5 sm:gap-2"
        style={{
          gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))`,
          gridTemplateRows: `minmax(3.5rem, auto) repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {categories.map((category, c) => (
          <div
            key={`h${c}`}
            className="tile animate-rise relative flex items-center justify-center rounded-lg px-1.5 py-2 text-center"
            style={{ gridColumn: c + 1, gridRow: 1, animationDelay: `${c * 70}ms` }}
          >
            {winter && <Snowcap className="pointer-events-none absolute inset-x-0 -top-1.5 w-full" />}
            <span className="line-clamp-3 text-xs leading-tight font-bold tracking-wide text-ink uppercase sm:text-sm lg:text-lg xl:text-2xl">
              {category.name}
            </span>
          </div>
        ))}
        {categories.flatMap((category, c) =>
          category.clues.map((clue, row) => {
            const ref = { round, category: c, row };
            const used = done.has(clueKey(ref));
            return (
              <button
                key={`${c}-${row}`}
                type="button"
                disabled={used}
                onClick={() => {
                  playSound(clue.double ? "double" : "select");
                  openClue(ref);
                }}
                aria-label={used ? `${category.name} ${clue.value}, done` : `${category.name} for ${clue.value}`}
                className={`animate-rise flex min-h-12 items-center justify-center rounded-lg transition ${used ? "bg-tile-used shadow-inner" : "tile tile-ink cursor-pointer font-display text-2xl tracking-wide hover:scale-[1.03] sm:text-4xl lg:text-5xl"}`}
                style={{ gridColumn: c + 1, gridRow: row + 2, animationDelay: `${(row + 1) * 60 + c * 30}ms` }}
              >
                {used ? "" : formatMoney(clue.value)}
              </button>
            );
          }),
        )}
      </div>
      {left === 0 && (
        <div className="animate-fade-in absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 rounded-2xl bg-black/50 backdrop-blur-sm">
          <p className="font-display text-4xl tracking-wide text-ink uppercase sm:text-6xl">
            {game.rounds[round].name} complete
          </p>
          <NextStep round={round} />
        </div>
      )}
    </div>
  );
}

export function RoundTabs() {
  const { game, round, phase, answered } = useSession();
  const { setRound, goToFinal } = useGame.getState();
  const tabs = [
    ...game.rounds.map((r, i) => ({
      label: r.name,
      active: phase === "board" && round === i,
      left: cluesLeft(game, i as RoundIndex, answered),
      go: () => setRound(i as RoundIndex),
    })),
    ...(finalComplete(game.final)
      ? [{ label: "Final", active: phase === "final", left: undefined, go: goToFinal }]
      : []),
  ];

  return (
    <div role="tablist" className="flex rounded-xl bg-black/25 p-1">
      {tabs.map((tab, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.go}
          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-base font-semibold transition sm:px-4 ${tab.active ? "bg-accent text-accent-ink" : "text-muted hover:text-ink"}`}
        >
          {tab.label}
          {tab.left !== undefined && tab.left > 0 && (
            <span className={`rounded-full px-1.5 text-xs ${tab.active ? "bg-black/15" : "bg-white/10"}`}>
              {tab.left}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
