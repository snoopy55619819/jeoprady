import { useEffect, useRef } from "react";
import { Confetti } from "../components/Confetti";
import { formatMoney, standings, type Standing } from "../game/rules";
import { useGame, useSession } from "../game/store";
import { usePrefs } from "../game/prefs";
import { playSound } from "../lib/sound";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

const PODIUM_ORDER = [1, 0, 2];

const STEP: Record<number, string> = {
  1: "h-28 sm:h-36",
  2: "h-20 sm:h-26",
  3: "h-14 sm:h-18",
};

function headline(winners: Standing[]): string {
  if (winners.length === 1) return `${winners[0].player.name} wins!`;
  if (winners.length === 2) return `${winners[0].player.name} & ${winners[1].player.name} tie!`;
  return `It's a ${winners.length}-way tie!`;
}

export function Results() {
  const session = useSession();
  const backToBoard = useGame((s) => s.backToBoard);
  const exit = useGame((s) => s.exit);
  const ranked = standings(session.players);
  const winners = ranked.filter((s) => s.rank === 1);
  const podium = PODIUM_ORDER.map((i) => ranked[i]).filter((s): s is Standing => s !== undefined);

  const played = useRef(false);

  useEffect(() => {
    if (played.current) return;
    played.current = true;
    playSound("fanfare");
  }, []);

  const playAgain = () => {
    const { start, beginPlay } = useGame.getState();
    start(
      session.source,
      session.players.map((p) => p.name),
    );
    beginPlay(usePrefs.getState().randomDoubles);
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col items-center justify-center gap-5 px-4 py-4 sm:px-8">
      <Confetti />
      <header className="animate-pop-in flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-semibold tracking-[0.3em] text-muted uppercase">{session.game.name}</p>
        <h1 className="font-display text-5xl tracking-wide text-balance text-accent uppercase sm:text-7xl">
          {headline(winners)}
        </h1>
        <p className="font-display text-2xl tracking-wide text-festive">{formatMoney(winners[0].player.score)}</p>
      </header>

      <ol className="flex w-full max-w-3xl items-end justify-center gap-3 sm:gap-5" aria-label="Podium">
        {podium.map((standing, i) => (
          <PodiumStep key={standing.player.id} standing={standing} delay={300 + i * 150} />
        ))}
      </ol>

      {ranked.length > 3 && (
        <ol className="flex flex-wrap justify-center gap-2" aria-label="Everyone else">
          {ranked.slice(3).map(({ player, rank }) => (
            <li key={player.id} className="panel flex items-center gap-3 rounded-xl px-4 py-2">
              <span className="font-display text-lg text-muted">#{rank}</span>
              <span className="max-w-40 truncate font-semibold">{player.name}</span>
              <span className="font-display text-lg tracking-wide text-accent">{formatMoney(player.score)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="ghost" onClick={backToBoard}>
          <Icon name="arrowLeft" className="size-4" />
          Back to board
        </Button>
        <Button variant="primary" size="lg" onClick={playAgain}>
          <Icon name="play" className="size-4" />
          Play again
        </Button>
        <Button size="lg" onClick={exit}>
          <Icon name="home" className="size-4" />
          Home
        </Button>
      </div>
    </div>
  );
}

function PodiumStep({ standing, delay }: { standing: Standing; delay: number }) {
  const { player, rank } = standing;
  const first = rank === 1;

  return (
    <li
      className="animate-rise flex w-1/3 max-w-56 flex-col items-center gap-2"
      style={{ animationDelay: `${delay}ms` }}
    >
      {first && <Icon name="star" className="size-8 text-festive" />}
      <p className={`w-full truncate text-center font-bold ${first ? "text-2xl" : "text-lg"}`}>{player.name}</p>
      <p className={`font-display tracking-wide text-accent ${first ? "text-3xl" : "text-2xl"}`}>
        {formatMoney(player.score)}
      </p>
      <div className={`tile flex w-full items-start justify-center rounded-t-2xl pt-3 ${STEP[rank]}`}>
        <span className={`tile-ink font-display ${first ? "text-6xl" : "text-4xl"}`}>{rank}</span>
      </div>
    </li>
  );
}
