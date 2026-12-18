import type { Game } from "../game/types";
import { useGames } from "../lib/useGames";
import { supabaseConfigured } from "../lib/supabase";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

interface HomeProps {
  onPlay: (game: Game) => void;
  onEdit: (game?: Game) => void;
}

function gameStats(game: Game) {
  const clues = game.rounds.flatMap((r) => r.categories.flatMap((c) => c.clues));
  return {
    clues: clues.length,
    media: clues.filter((c) => c.media).length,
    doubles: clues.filter((c) => c.double).length,
    categories: game.rounds.flatMap((r) => r.categories.map((c) => c.name)).filter(Boolean),
  };
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

function GameCard({ game, index, onPlay, onEdit }: { game: Game; index: number } & HomeProps) {
  const stats = gameStats(game);
  return (
    <article
      className="panel animate-rise group flex flex-col rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-accent"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-2xl leading-tight tracking-wide text-ink uppercase">{game.name}</h3>
        <span className="shrink-0 text-xs text-muted">{dateFormat.format(new Date(game.createdAt))}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{stats.categories.slice(0, 6).join(" · ")}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-muted">{stats.clues} clues</span>
        {stats.media > 0 && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-muted">{stats.media} with media</span>
        )}
        {stats.doubles > 0 && (
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-accent">{stats.doubles}× double points</span>
        )}
      </div>
      <div className="mt-auto flex gap-2 pt-5">
        <Button variant="primary" className="flex-1" onClick={() => onPlay(game)}>
          <Icon name="play" className="size-4" /> Play
        </Button>
        <Button variant="secondary" aria-label={`Edit ${game.name}`} onClick={() => onEdit(game)}>
          <Icon name="edit" className="size-4" /> Edit
        </Button>
      </div>
    </article>
  );
}

export function Home({ onPlay, onEdit }: HomeProps) {
  const { state, reload } = useGames();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <section className="animate-rise py-8 text-center sm:py-12">
        <p className="text-sm font-semibold tracking-[0.3em] text-festive uppercase">Game night</p>
        <h2 className="mt-2 font-display text-5xl tracking-wide text-ink uppercase sm:text-7xl">Pick a board</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          Choose a game to host, or build a new one. Scores survive a page refresh, so nobody loses their lead.
        </p>
      </section>

      {!supabaseConfigured ? (
        <div className="panel rounded-2xl p-6 text-center">
          <p className="font-semibold">Supabase isn't configured.</p>
          <p className="mt-1 text-sm text-muted">
            Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to a .env file, then restart the dev server.
          </p>
        </div>
      ) : state.status === "error" ? (
        <div className="panel rounded-2xl p-6 text-center">
          <p className="font-semibold">Couldn't load games</p>
          <p className="mt-1 text-sm text-muted">{state.message}</p>
          <Button className="mt-4" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => onEdit()}
            className="animate-rise flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line p-5 text-muted transition hover:border-accent hover:text-accent"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10">
              <Icon name="plus" className="size-6" />
            </span>
            <span className="font-display text-2xl tracking-wide uppercase">New game</span>
          </button>
          {state.status === "loading"
            ? Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="panel min-h-52 animate-pulse rounded-2xl opacity-60" />
              ))
            : state.games.map((game, i) => (
                <GameCard key={game.id} game={game} index={i + 1} onPlay={onPlay} onEdit={onEdit} />
              ))}
        </div>
      )}
    </div>
  );
}
