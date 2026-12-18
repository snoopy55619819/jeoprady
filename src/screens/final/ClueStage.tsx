import { useGame, useSession } from "../../game/store";
import { Button } from "../../ui/Button";
import { Icon } from "../../ui/Icon";
import { MediaView } from "../../components/MediaView";
import { CategoryCard, FinalShell } from "./FinalShell";
import { useCountdown } from "./useCountdown";

const SECONDS = 30;

export function ClueStage() {
  const { game } = useSession();
  const setFinalStage = useGame((s) => s.setFinalStage);
  const { final } = game;
  const prompt = final.prompt.trim();

  return (
    <FinalShell
      stage="clue"
      footer={
        <>
          <Timer />
          <Button variant="primary" size="lg" className="px-8 text-lg" onClick={() => setFinalStage("answer")}>
            Reveal answer
            <Icon name="arrowRight" />
          </Button>
        </>
      }
    >
      <CategoryCard category={final.category} size="sm" />
      <div className="animate-pop-in flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-4">
        {prompt && (
          <p
            className={`max-w-5xl shrink-0 text-center font-display leading-tight tracking-wide text-balance uppercase ${
              final.media ? "text-3xl sm:text-4xl" : "text-4xl sm:text-6xl"
            }`}
          >
            {prompt}
          </p>
        )}
        {final.media && (
          <div className="relative min-h-40 w-full flex-1">
            <div className="absolute inset-0 flex items-center justify-center">
              <MediaView media={final.media} className="max-h-full" />
            </div>
          </div>
        )}
      </div>
    </FinalShell>
  );
}

function Timer() {
  const { left, start } = useCountdown(SECONDS);

  if (left === null) {
    return (
      <Button size="lg" onClick={start}>
        <Icon name="play" className="size-4" />
        Start {SECONDS}s timer
      </Button>
    );
  }

  const urgent = left <= 5;
  const fill = Math.max(left - 1, 0) / SECONDS;

  return (
    <div className="flex w-full max-w-md items-center gap-3" role="timer" aria-live="off">
      <div className="h-4 min-w-24 flex-1 overflow-hidden rounded-full border border-line bg-black/30">
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${urgent ? "bg-bad" : "bg-accent"}`}
          style={{ width: `${fill * 100}%` }}
        />
      </div>
      <span
        key={left}
        className={`font-display text-3xl tracking-wide whitespace-nowrap tabular-nums ${urgent ? "animate-score-bump text-bad" : "text-ink"}`}
      >
        {left === 0 ? "Time's up!" : `${left}s`}
      </span>
      {left === 0 && (
        <Button size="sm" variant="ghost" onClick={start}>
          <Icon name="undo" className="size-4" />
          Restart
        </Button>
      )}
    </div>
  );
}
