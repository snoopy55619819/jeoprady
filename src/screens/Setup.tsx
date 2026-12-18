import { useRef, useState, type KeyboardEvent } from "react";
import { usePrefs } from "../game/prefs";
import { MAX_PLAYERS, MIN_PLAYERS } from "../game/rules";
import { useGame, useSession } from "../game/store";
import { usePreloadImages } from "../lib/usePreloadImages";
import { Button } from "../ui/Button";
import { Switch, TextInput } from "../ui/Field";
import { Icon } from "../ui/Icon";

export function Setup() {
  const session = useSession();
  const { addPlayer, removePlayer, renamePlayer, beginPlay, exit } = useGame.getState();
  const deductOnWrong = usePrefs((s) => s.deductOnWrong);
  const setDeductOnWrong = usePrefs((s) => s.setDeductOnWrong);
  const rememberPlayerNames = usePrefs((s) => s.rememberPlayerNames);
  const randomDoubles = usePrefs((s) => s.randomDoubles);
  const setRandomDoubles = usePrefs((s) => s.setRandomDoubles);
  const startButton = useRef<HTMLButtonElement>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const { players, game } = session;
  const images = usePreloadImages(game);

  const add = () => {
    addPlayer(`Player ${players.length + 1}`);
    const added = useGame.getState().session?.players;
    setFocusId(added?.[added.length - 1]?.id ?? null);
  };

  const start = () => {
    rememberPlayerNames(players.map((p) => p.name.trim()).filter(Boolean));
    beginPlay(randomDoubles);
  };

  const nextField = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const inputs = e.currentTarget.closest("ol")?.querySelectorAll("input");
    const next = inputs?.[index + 1];
    if (next) next.focus();
    else startButton.current?.focus();
  };

  const doubles = game.rounds.flatMap((r) => r.categories.flatMap((c) => c.clues)).filter((c) => c.double).length;
  const roundsWithoutDoubles = game.rounds.filter(
    (r) => r.categories.length > 0 && !r.categories.some((c) => c.clues.some((q) => q.double)),
  ).length;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 sm:px-6">
      <section className="animate-rise py-8 text-center">
        <p className="text-sm font-semibold tracking-[0.3em] text-festive uppercase">Tonight's game</p>
        <h2 className="mt-2 font-display text-5xl tracking-wide text-ink uppercase sm:text-6xl">{game.name}</h2>
        {images.total > 0 && (
          <p className="mt-2 text-sm text-muted" aria-live="polite">
            {images.loaded + images.failed.length < images.total
              ? `Getting pictures ready: ${images.loaded} of ${images.total}`
              : images.failed.length > 0
                ? `${images.failed.length} of ${images.total} pictures couldn't be loaded. Check them in the editor.`
                : `All ${images.total} pictures are ready.`}
          </p>
        )}
        {doubles > 0 && (
          <p className="mt-2 text-sm text-muted">
            {doubles} double-points {doubles === 1 ? "clue is" : "clues are"} hiding on the board.
          </p>
        )}
      </section>

      <form
        className="panel animate-rise rounded-2xl p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-2xl tracking-wide text-accent uppercase">Players</h3>
          <span className="text-sm text-muted">
            {players.length} of {MAX_PLAYERS}
          </span>
        </div>
        <ol className="mt-4 space-y-2">
          {players.map((player, i) => (
            <li key={player.id} className="animate-pop-in flex items-center gap-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-display text-lg text-accent-ink">
                {i + 1}
              </span>
              <TextInput
                aria-label={`Player ${i + 1} name`}
                value={player.name}
                autoFocus={player.id === focusId}
                maxLength={24}
                onChange={(e) => renamePlayer(player.id, e.target.value)}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => nextField(e, i)}
                className="h-11 text-base font-semibold"
              />
              <Button
                variant="ghost"
                aria-label={`Remove ${player.name || `player ${i + 1}`}`}
                disabled={players.length <= MIN_PLAYERS}
                onClick={() => removePlayer(player.id)}
              >
                <Icon name="x" />
              </Button>
            </li>
          ))}
        </ol>
        {players.length < MAX_PLAYERS && (
          <Button variant="ghost" className="mt-2 w-full border border-dashed border-line" onClick={add}>
            <Icon name="plus" className="size-4" /> Add player
          </Button>
        )}

        <div className="mt-5 border-t border-line/40 pt-3">
          <Switch
            label="Wrong answers lose points"
            hint="Leave off for a friendly game. You can change it from settings at any time."
            checked={deductOnWrong}
            onChange={setDeductOnWrong}
          />
          {roundsWithoutDoubles > 0 && (
            <Switch
              label="Hide surprise double points"
              hint={`Secretly makes one clue worth double in ${roundsWithoutDoubles === 2 ? "each round" : "the round"} that has none.`}
              checked={randomDoubles}
              onChange={setRandomDoubles}
            />
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={exit}>
            <Icon name="arrowLeft" className="size-4" /> Pick another game
          </Button>
          <Button ref={startButton} type="submit" variant="primary" size="lg">
            Start the game <Icon name="arrowRight" className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
