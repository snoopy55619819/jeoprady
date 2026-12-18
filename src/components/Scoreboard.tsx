import { useState } from "react";
import { formatMoney } from "../game/rules";
import { useGame, useSession } from "../game/store";
import type { Player, ScoreEvent } from "../game/types";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { TextInput } from "../ui/Field";
import { Icon } from "../ui/Icon";

const STEPS = [100, 200, 500];

function AdjustDialog({ player, onClose }: { player: Player; onClose: () => void }) {
  const adjustScore = useGame((s) => s.adjustScore);
  const [custom, setCustom] = useState("");
  const amount = Number.parseInt(custom, 10);

  const apply = (delta: number) => {
    adjustScore(player.id, delta);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} label={`Adjust ${player.name}'s score`} className="max-w-sm p-6">
      <h2 className="font-display text-3xl tracking-wide text-accent uppercase">{player.name}</h2>
      <p className="font-display text-5xl text-ink">{formatMoney(player.score)}</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {STEPS.map((step) => (
          <Button key={`+${step}`} variant="good" onClick={() => apply(step)}>
            +{step}
          </Button>
        ))}
        {STEPS.map((step) => (
          <Button key={`-${step}`} variant="bad" onClick={() => apply(-step)}>
            −{step}
          </Button>
        ))}
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (Number.isFinite(amount)) apply(amount);
        }}
      >
        <TextInput
          inputMode="numeric"
          placeholder="Custom, e.g. -300"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^\d-]/g, ""))}
        />
        <Button type="submit" variant="primary" disabled={!Number.isFinite(amount) || amount === 0}>
          Apply
        </Button>
      </form>
    </Dialog>
  );
}

function describe(event: ScoreEvent, players: Player[]): string {
  if (event.kind === "skip") return "Nobody";
  const name = players.find((p) => p.id === event.playerId)?.name ?? "player";
  const amount = event.delta === 0 ? "$0" : `${event.delta > 0 ? "+" : ""}${formatMoney(event.delta)}`;
  return `${amount} ${name}`;
}

export function Scoreboard() {
  const { players, history } = useSession();
  const undo = useGame((s) => s.undo);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const top = Math.max(...players.map((p) => p.score));
  const last = history[history.length - 1];
  const adjustingPlayer = players.find((p) => p.id === adjusting);

  return (
    <footer className="relative z-10 px-3 pb-3 sm:px-6 sm:pb-5">
      <div className="mx-auto flex max-w-7xl items-stretch gap-2 sm:gap-3">
        <ul
          className="grid flex-1 gap-2 sm:gap-3"
          style={{ gridTemplateColumns: `repeat(${players.length}, minmax(0, 1fr))` }}
        >
          {players.map((player) => {
            const leading = top > 0 && player.score === top;
            return (
              <li key={player.id}>
                <button
                  type="button"
                  onClick={() => setAdjusting(player.id)}
                  title="Adjust score"
                  className={`panel relative w-full rounded-xl px-2 py-2 text-center transition hover:border-accent sm:py-3 ${leading ? "border-accent shadow-[0_0_24px_-6px_var(--accent)]" : ""}`}
                >
                  {leading && <Icon name="star" className="absolute top-2 right-2 size-4 fill-accent text-accent" />}
                  <span className="block truncate text-base font-semibold text-muted sm:text-lg">{player.name}</span>
                  <span
                    key={player.score}
                    className={`animate-score-bump block font-display text-2xl tracking-wide sm:text-4xl ${player.score < 0 ? "text-bad" : "text-ink"}`}
                  >
                    {formatMoney(player.score)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <Button
          variant="secondary"
          className="h-auto flex-col !gap-0.5 px-3"
          disabled={!last}
          onClick={undo}
          title={last ? `Undo ${describe(last, players)}` : "Nothing to undo"}
        >
          <Icon name="undo" />
          <span className="max-w-24 truncate text-xs font-medium text-muted">
            {last ? describe(last, players) : "Undo"}
          </span>
        </Button>
      </div>
      {adjustingPlayer && <AdjustDialog player={adjustingPlayer} onClose={() => setAdjusting(null)} />}
    </footer>
  );
}
