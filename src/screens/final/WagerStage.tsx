import { useState } from "react";
import { formatMoney, maxWager } from "../../game/rules";
import { usePrefs } from "../../game/prefs";
import { useGame, useSession } from "../../game/store";
import type { Player } from "../../game/types";
import { Button } from "../../ui/Button";
import { Switch, TextInput } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { CategoryCard, FinalShell } from "./FinalShell";

export function WagerStage() {
  const { game, players, final } = useSession();
  const setFinalStage = useGame((s) => s.setFinalStage);
  const backToBoard = useGame((s) => s.backToBoard);
  const hidden = usePrefs((s) => s.hideWagers);
  const setHidden = usePrefs((s) => s.setHideWagers);
  const ready = players.filter((p) => final.wagers[p.id] !== undefined || maxWager(p.score) === 0).length;
  const allIn = ready === players.length;

  return (
    <FinalShell
      stage="wagers"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={backToBoard}>
            <Icon name="arrowLeft" className="size-4" />
            Back to board
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setFinalStage("category")}>
            Category
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="px-8 text-lg"
            disabled={!allIn}
            onClick={() => setFinalStage("clue")}
          >
            Reveal clue
            <Icon name="arrowRight" />
          </Button>
        </>
      }
    >
      <CategoryCard category={game.final.category} size="sm" />
      <div className="panel w-full max-w-3xl rounded-2xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl tracking-wide uppercase">Make your wagers</h2>
            <p className="text-sm text-muted" aria-live="polite">
              {allIn ? "All locked in" : `${ready} of ${players.length} in`}
            </p>
          </div>
          <div className="w-40">
            <Switch checked={hidden} onChange={setHidden} label="Hide wagers" />
          </div>
        </div>
        <ul className="divide-y divide-line">
          {players.map((player, i) => (
            <WagerRow key={player.id} player={player} wager={final.wagers[player.id]} hidden={hidden} delay={i * 70} />
          ))}
        </ul>
      </div>
    </FinalShell>
  );
}

interface WagerRowProps {
  player: Player;
  wager: number | undefined;
  hidden: boolean;
  delay: number;
}

function WagerRow({ player, wager, hidden, delay }: WagerRowProps) {
  const setWager = useGame((s) => s.setWager);
  const max = maxWager(player.score);
  const set = wager !== undefined || max === 0;

  return (
    <li
      className="animate-rise flex flex-wrap items-center gap-x-4 gap-y-2 py-2"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex min-w-32 flex-1 items-baseline gap-3">
        <p className="flex min-w-0 items-center gap-2 text-lg font-bold">
          <span
            aria-label={set ? "Wager set" : "Wager not set"}
            className={`grid size-5 shrink-0 place-items-center rounded-full ${set ? "bg-good text-white" : "border-2 border-line"}`}
          >
            {set && <Icon name="check" className="size-3.5" />}
          </span>
          <span className="truncate">{player.name}</span>
        </p>
        <p className="shrink-0 font-display text-xl tracking-wide text-accent">{formatMoney(player.score)}</p>
      </div>
      {max === 0 ? (
        <span className="text-sm text-muted">No points yet, so this one plays for fun at $0</span>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <WagerInput
            label={`${player.name}'s wager`}
            wager={wager}
            max={max}
            hidden={hidden}
            onChange={(value) => setWager(player.id, value)}
          />
          <Button size="sm" onClick={() => setWager(player.id, 0)}>
            $0
          </Button>
          <Button size="sm" onClick={() => setWager(player.id, Math.floor(max / 2))}>
            Half
          </Button>
          <Button size="sm" variant="primary" onClick={() => setWager(player.id, max)}>
            All in
          </Button>
        </div>
      )}
    </li>
  );
}

interface WagerInputProps {
  label: string;
  wager: number | undefined;
  max: number;
  hidden: boolean;
  onChange: (value: number | null) => void;
}

function WagerInput({ label, wager, max, hidden, onChange }: WagerInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? (wager === undefined ? "" : String(wager));
  const over = draft !== null && Number(draft) > max;

  return (
    <label className="relative flex items-center">
      <span className="sr-only">{label}</span>
      <span className="pointer-events-none absolute left-3 font-display text-lg text-muted">$</span>
      <TextInput
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={`0 - ${max.toLocaleString("en-US")}`}
        aria-invalid={over}
        value={value}
        onChange={(e) => {
          const next = e.target.value.replace(/[^\d]/g, "");
          setDraft(next);
          onChange(next === "" ? null : Number(next));
        }}
        onBlur={() => setDraft(null)}
        className={`h-10 w-40 pl-7 font-display text-xl tracking-wide ${hidden ? "[-webkit-text-security:disc]" : ""} ${over ? "border-bad" : ""}`}
      />
    </label>
  );
}
