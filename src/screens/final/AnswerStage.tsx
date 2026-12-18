import { formatMoney } from "../../game/rules";
import { usePrefs } from "../../game/prefs";
import { useGame, useSession } from "../../game/store";
import type { Player } from "../../game/types";
import { Button } from "../../ui/Button";
import { Icon } from "../../ui/Icon";
import { FinalShell } from "./FinalShell";

export function AnswerStage() {
  const { game, players, final, history } = useSession();
  const deductOnWrong = usePrefs((s) => s.deductOnWrong);
  const finish = useGame((s) => s.finish);
  const undo = useGame((s) => s.undo);
  const done = players.every((p) => p.id in final.results);
  const canUndo = history[history.length - 1]?.kind === "final";

  return (
    <FinalShell
      stage="answer"
      footer={
        (canUndo || done) && (
          <>
            {canUndo && (
              <Button variant="ghost" onClick={undo}>
                <Icon name="undo" className="size-4" />
                Undo last
              </Button>
            )}
            {done && (
              <Button variant="primary" size="lg" className="animate-pop-in px-8 text-lg" onClick={finish}>
                <Icon name="star" />
                See results
              </Button>
            )}
          </>
        )
      }
    >
      <div className="flex w-full max-w-4xl shrink-0 flex-col items-center gap-2 text-center">
        <p className="text-sm font-semibold tracking-[0.25em] text-muted uppercase">{game.final.category}</p>
        {game.final.prompt.trim() && (
          <p className="line-clamp-2 text-base text-muted text-balance">{game.final.prompt}</p>
        )}
        <div className="tile animate-pop-in w-full rounded-2xl px-6 py-4">
          <p className="tile-ink font-display text-4xl tracking-wide break-words uppercase sm:text-5xl">
            {game.final.answer}
          </p>
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-2">
        <p className="text-sm text-muted">
          {deductOnWrong ? "Wrong answers lose the wager" : "Wrong answers don't lose points"}
        </p>
        <ul className="grid w-full grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-3">
          {players.map((player, i) => (
            <PlayerResult
              key={player.id}
              player={player}
              wager={final.wagers[player.id] ?? 0}
              result={final.results[player.id]}
              delta={history.find((e) => e.kind === "final" && e.playerId === player.id)?.delta}
              deductOnWrong={deductOnWrong}
              delay={i * 80}
            />
          ))}
        </ul>
      </div>
    </FinalShell>
  );
}

interface PlayerResultProps {
  player: Player;
  wager: number;
  result: boolean | undefined;
  delta: number | undefined;
  deductOnWrong: boolean;
  delay: number;
}

function PlayerResult({ player, wager, result, delta, deductOnWrong, delay }: PlayerResultProps) {
  const scoreFinal = useGame((s) => s.scoreFinal);
  const scored = result !== undefined;
  const ring = !scored ? "" : result ? "ring-2 ring-good" : "ring-2 ring-bad";

  return (
    <li
      className={`panel animate-rise flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center ${ring}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="w-full truncate text-lg font-bold">{player.name}</p>
      <p className="text-sm font-semibold tracking-widest text-muted uppercase">
        Wagered <span className="font-display text-lg tracking-wide text-ink">{formatMoney(wager)}</span>
      </p>
      <span key={player.score} className="animate-score-bump font-display text-3xl tracking-wide text-accent">
        {formatMoney(player.score)}
      </span>
      <div className="flex h-8 items-center gap-2">
        {scored ? (
          <span
            className={`animate-pop-in inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-bold text-white ${result ? "bg-good" : "bg-bad"}`}
          >
            <Icon name={result ? "check" : "x"} className="size-4" />
            {result ? "Correct" : "Incorrect"}
            {delta !== undefined && delta !== 0 && ` ${delta > 0 ? "+" : ""}${formatMoney(delta)}`}
          </span>
        ) : (
          <>
            <Button variant="good" size="sm" onClick={() => scoreFinal(player.id, true, deductOnWrong)}>
              <Icon name="check" className="size-4" />
              Correct
            </Button>
            <Button variant="bad" size="sm" onClick={() => scoreFinal(player.id, false, deductOnWrong)}>
              <Icon name="x" className="size-4" />
              Incorrect
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
