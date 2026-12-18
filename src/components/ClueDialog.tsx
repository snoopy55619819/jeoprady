import { useEffect } from "react";
import { usePrefs } from "../game/prefs";
import { clueKey, clueWorth, formatMoney, getClue } from "../game/rules";
import { useGame, useSession } from "../game/store";
import type { ActiveClue, Clue, Player } from "../game/types";
import { playSound } from "../lib/sound";
import { useLatest } from "../lib/useLatest";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { MediaView } from "./MediaView";

const TYPING = "input,textarea,select,[contenteditable]";
const INTERACTIVE = "button,a,video,audio,iframe," + TYPING;

function within(target: EventTarget | null, selector: string) {
  return target instanceof Element && target.closest(selector) !== null;
}

function useKeys(handler: (e: KeyboardEvent) => void) {
  const ref = useLatest(handler);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || within(e.target, TYPING)) return;
      ref.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ref]);
}

function promptSize(clue: Clue) {
  if (clue.media) return "text-2xl sm:text-3xl";
  if ([...clue.prompt].length <= 12) return "text-6xl leading-tight tracking-wide sm:text-8xl";
  return "text-3xl leading-tight sm:text-5xl";
}

function isActivate(e: KeyboardEvent) {
  return (e.key === " " || e.key === "Enter") && !within(e.target, INTERACTIVE);
}

function DoubleSplash({ onContinue }: { onContinue: () => void }) {
  useKeys((e) => {
    if (isActivate(e)) {
      e.preventDefault();
      onContinue();
    }
  });
  return (
    <button
      type="button"
      onClick={onContinue}
      className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 p-8"
    >
      <span className="animate-double font-display text-7xl leading-none tracking-wide text-accent uppercase drop-shadow-[0_6px_0_rgba(0,0,0,0.45)] sm:text-9xl">
        Double
        <br />
        Points!
      </span>
      <span className="animate-fade-in text-muted [animation-delay:700ms]">Click or press space to see the clue</span>
    </button>
  );
}

interface PlayerRowProps {
  players: Player[];
  wrong: string[];
  worth: number;
  deductOnWrong: boolean;
  onCorrect: (id: string) => void;
  onWrong: (id: string) => void;
}

function PlayerRow({ players, wrong, worth, deductOnWrong, onCorrect, onWrong }: PlayerRowProps) {
  return (
    <ul className="flex flex-wrap justify-center gap-2 sm:gap-3">
      {players.map((player, i) => {
        const out = wrong.includes(player.id);
        return (
          <li
            key={player.id}
            className={`flex min-w-36 flex-col items-center gap-2 rounded-xl border border-line bg-black/20 p-2 transition ${out ? "opacity-40" : ""}`}
          >
            <span className="flex w-full items-center justify-between gap-2 px-1 text-sm">
              <span className="truncate text-base font-semibold">{player.name}</span>
              <kbd className="rounded bg-white/10 px-1.5 text-xs text-muted">{i + 1}</kbd>
            </span>
            <span className="flex w-full gap-1.5">
              <Button
                variant="good"
                size="md"
                className="flex-1"
                disabled={out}
                aria-label={`${player.name} got it, plus ${formatMoney(worth)}`}
                onClick={() => onCorrect(player.id)}
              >
                <Icon name="check" className="size-4" />
              </Button>
              <Button
                variant="bad"
                size="md"
                className="flex-1"
                disabled={out}
                aria-label={`${player.name} got it wrong${deductOnWrong ? `, minus ${formatMoney(worth)}` : ""}`}
                onClick={() => onWrong(player.id)}
              >
                <Icon name="x" className="size-4" />
              </Button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ClueBody({ active, clue }: { active: ActiveClue; clue: Clue }) {
  const { game, players } = useSession();
  const deductOnWrong = usePrefs((s) => s.deductOnWrong);
  const { revealAnswer, markCorrect, markWrong, closeClue } = useGame.getState();
  const category = game.rounds[active.round].categories[active.category].name;
  const worth = clueWorth(clue);
  const everyoneOut = players.every((p) => active.wrong.includes(p.id));

  const reveal = () => {
    if (active.revealed) return;
    playSound("reveal");
    revealAnswer();
  };
  const correct = (id: string) => {
    playSound("correct");
    markCorrect(id);
  };
  const wrong = (id: string) => {
    playSound("wrong");
    markWrong(id, deductOnWrong);
  };

  useKeys((e) => {
    if (isActivate(e)) {
      e.preventDefault();
      reveal();
      return;
    }
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    const player = digit ? players[Number(digit[1]) - 1] : undefined;
    if (player && !active.wrong.includes(player.id)) {
      e.preventDefault();
      if (e.shiftKey) wrong(player.id);
      else correct(player.id);
    }
  });

  return (
    <div className="flex h-[calc(100dvh-3rem)] max-h-[64rem] flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-line/50 px-5 py-3 sm:px-8">
        <span className="truncate text-base font-semibold tracking-widest text-muted uppercase sm:text-lg">
          {category}
        </span>
        <span className="flex items-center gap-2 font-display text-3xl tracking-wide text-tile-ink sm:text-4xl">
          {clue.double && (
            <span className="rounded-md bg-festive px-2 py-0.5 font-sans text-xs font-bold tracking-normal text-white">
              ×2
            </span>
          )}
          {formatMoney(worth)}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-5 py-4 text-center sm:px-10">
        {clue.prompt && (
          <p
            className={`max-w-5xl font-semibold text-balance text-ink uppercase ${promptSize(clue)}`}
          >
            {clue.prompt}
          </p>
        )}
        {clue.media && (
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <MediaView media={clue.media} className="max-h-full" />
          </div>
        )}
      </div>

      <div className="flex min-h-16 shrink-0 items-center justify-center px-5 pb-3">
        {active.revealed ? (
          <p className="animate-pop-in rounded-xl bg-accent px-6 py-3 text-center font-display text-2xl tracking-wide text-accent-ink uppercase sm:text-4xl">
            {clue.answer}
          </p>
        ) : (
          <Button variant="primary" size="lg" onClick={reveal}>
            Reveal answer <kbd className="rounded bg-black/15 px-1.5 text-xs">Space</kbd>
          </Button>
        )}
      </div>

      <div className="shrink-0 border-t border-line/50 bg-black/15 px-4 py-3 sm:px-8">
        <p className="mb-2 text-center text-sm font-semibold tracking-widest text-muted uppercase">
          Who got it? <span className="font-normal normal-case">(number keys; hold Shift for wrong)</span>
        </p>
        <PlayerRow
          players={players}
          wrong={active.wrong}
          worth={worth}
          deductOnWrong={deductOnWrong}
          onCorrect={correct}
          onWrong={wrong}
        />
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button variant={everyoneOut ? "primary" : "secondary"} onClick={() => closeClue(true)}>
            Nobody got it
          </Button>
          <Button variant="ghost" onClick={() => closeClue(false)}>
            Back to board <kbd className="rounded bg-white/10 px-1.5 text-xs">Esc</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ClueDialog() {
  const { game, activeClue } = useSession();
  const { dismissSplash, closeClue } = useGame.getState();
  const clue = activeClue && getClue(game, activeClue);
  const showSplash = Boolean(clue?.double && activeClue && !activeClue.splashSeen);

  return (
    <Dialog
      open={Boolean(activeClue && clue)}
      onClose={() => closeClue(false)}
      closeOnBackdrop={false}
      label="Clue"
      className="max-w-6xl bg-[var(--bg)]/95"
    >
      {activeClue &&
        clue &&
        (showSplash ? (
          <DoubleSplash onContinue={dismissSplash} />
        ) : (
          <ClueBody key={clueKey(activeClue)} active={activeClue} clue={clue} />
        ))}
    </Dialog>
  );
}
