import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_PLAYERS, MIN_PLAYERS, clampWager, clueKey, clueWorth, finalDelta, getClue, wrongDelta } from "./rules";
import type { ClueRef, FinalStage, Game, Player, RoundIndex, ScoreEvent, ScoreEventKind, Session } from "./types";

const newId = () => crypto.randomUUID();

function omit<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}

const emptyFinal = (): Session["final"] => ({ stage: "category", wagers: {}, results: {} });

export function withSurpriseDoubles(game: Game, random: () => number = Math.random): Game {
  const rounds = game.rounds.map((round) => {
    const slots = round.categories.flatMap((category, c) => category.clues.map((clue, row) => ({ c, row, clue })));
    if (slots.length === 0 || slots.some((s) => s.clue.double)) return round;
    const pool = slots.filter((s) => s.row > 0);
    const pick = (pool.length ? pool : slots)[Math.floor(random() * (pool.length || slots.length))];
    return {
      ...round,
      categories: round.categories.map((category, c) =>
        c !== pick.c
          ? category
          : {
              ...category,
              clues: category.clues.map((clue, row) => (row === pick.row ? { ...clue, double: true } : clue)),
            },
      ),
    };
  }) as Game["rounds"];
  return { ...game, rounds };
}

interface GameStore {
  session: Session | null;
  start: (game: Game, playerNames: string[]) => void;
  exit: () => void;
  addPlayer: (name: string) => void;
  removePlayer: (playerId: string) => void;
  renamePlayer: (playerId: string, name: string) => void;
  beginPlay: (surpriseDoubles: boolean) => void;
  setRound: (round: RoundIndex) => void;
  openClue: (ref: ClueRef) => void;
  dismissSplash: () => void;
  revealAnswer: () => void;
  markCorrect: (playerId: string) => void;
  markWrong: (playerId: string, deductOnWrong: boolean) => void;
  closeClue: (resolved: boolean) => void;
  adjustScore: (playerId: string, delta: number) => void;
  undo: () => void;
  goToFinal: () => void;
  backToBoard: () => void;
  setFinalStage: (stage: FinalStage) => void;
  setWager: (playerId: string, wager: number | null) => void;
  scoreFinal: (playerId: string, correct: boolean, deductOnWrong: boolean) => void;
  finish: () => void;
}

type Patch = Partial<Session> | null;

function record(
  s: Session,
  kind: ScoreEventKind,
  playerId: string | null,
  delta: number,
  clue?: ClueRef,
  revealed?: boolean,
): Pick<Session, "players" | "history"> {
  const event: ScoreEvent = { id: newId(), kind, playerId, delta, clue, revealed };
  return {
    players: s.players.map((p) => (p.id === playerId ? { ...p, score: p.score + delta } : p)),
    history: [...s.history, event],
  };
}

function wrongFor(history: ScoreEvent[], key: string): string[] {
  return history
    .filter((e) => e.kind === "wrong" && e.clue && clueKey(e.clue) === key && e.playerId)
    .map((e) => e.playerId as string);
}

function undoLast(s: Session): Patch {
  const last = s.history[s.history.length - 1];
  if (!last) return null;
  const history = s.history.slice(0, -1);
  const patch: Partial<Session> = {
    history,
    players: s.players.map((p) => (p.id === last.playerId ? { ...p, score: p.score - last.delta } : p)),
  };
  const key = last.clue && clueKey(last.clue);

  if (last.clue && key && (last.kind === "correct" || last.kind === "skip")) {
    patch.answered = s.answered.filter((k) => k !== key);
    patch.activeClue = s.activeClue ?? {
      ...last.clue,
      revealed: last.revealed ?? true,
      splashSeen: true,
      wrong: wrongFor(history, key),
    };
  }
  if (last.kind === "wrong" && key && s.activeClue && clueKey(s.activeClue) === key) {
    patch.activeClue = { ...s.activeClue, wrong: s.activeClue.wrong.filter((id) => id !== last.playerId) };
  }
  if (last.kind === "final" && last.playerId) {
    patch.final = { ...s.final, results: omit(s.final.results, last.playerId) };
  }
  return patch;
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      const update = (fn: (s: Session) => Patch) => {
        const s = get().session;
        if (!s) return;
        const patch = fn(s);
        if (patch) set({ session: { ...s, ...patch } });
      };

      return {
        session: null,

        start: (game, playerNames) => {
          const names = playerNames
            .map((n) => n.trim())
            .filter(Boolean)
            .slice(0, MAX_PLAYERS);
          const players: Player[] = (names.length ? names : ["Player 1"]).map((name) => ({
            id: newId(),
            name,
            score: 0,
          }));
          set({
            session: {
              source: game,
              game,
              phase: "setup",
              players,
              round: 0,
              answered: [],
              activeClue: null,
              history: [],
              final: emptyFinal(),
            },
          });
        },

        exit: () => set({ session: null }),

        addPlayer: (name) =>
          update((s) =>
            s.players.length >= MAX_PLAYERS ? null : { players: [...s.players, { id: newId(), name, score: 0 }] },
          ),

        removePlayer: (playerId) =>
          update((s) =>
            s.players.length <= MIN_PLAYERS
              ? null
              : {
                  players: s.players.filter((p) => p.id !== playerId),
                  history: s.history.filter((e) => e.playerId !== playerId),
                  activeClue: s.activeClue && {
                    ...s.activeClue,
                    wrong: s.activeClue.wrong.filter((id) => id !== playerId),
                  },
                  final: {
                    ...s.final,
                    wagers: omit(s.final.wagers, playerId),
                    results: omit(s.final.results, playerId),
                  },
                },
          ),

        renamePlayer: (playerId, name) =>
          update((s) => ({ players: s.players.map((p) => (p.id === playerId ? { ...p, name } : p)) })),

        beginPlay: (surpriseDoubles) =>
          update((s) => ({
            phase: "board",
            game: surpriseDoubles ? withSurpriseDoubles(s.source) : s.source,
            players: s.players.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}` })),
          })),

        setRound: (round) => update(() => ({ round, phase: "board", activeClue: null })),

        openClue: (ref) =>
          update((s) =>
            s.activeClue || s.answered.includes(clueKey(ref)) || !getClue(s.game, ref)
              ? null
              : { activeClue: { ...ref, revealed: false, splashSeen: false, wrong: [] } },
          ),

        dismissSplash: () => update((s) => s.activeClue && { activeClue: { ...s.activeClue, splashSeen: true } }),

        revealAnswer: () => update((s) => s.activeClue && { activeClue: { ...s.activeClue, revealed: true } }),

        markCorrect: (playerId) =>
          update((s) => {
            const active = s.activeClue;
            const clue = active && getClue(s.game, active);
            if (!active || !clue || active.wrong.includes(playerId)) return null;
            const ref = { round: active.round, category: active.category, row: active.row };
            return {
              ...record(s, "correct", playerId, clueWorth(clue), ref, active.revealed),
              answered: [...s.answered, clueKey(ref)],
              activeClue: null,
            };
          }),

        markWrong: (playerId, deductOnWrong) =>
          update((s) => {
            const active = s.activeClue;
            const clue = active && getClue(s.game, active);
            if (!active || !clue || active.wrong.includes(playerId)) return null;
            const ref = { round: active.round, category: active.category, row: active.row };
            return {
              ...record(s, "wrong", playerId, wrongDelta(clue, deductOnWrong), ref),
              activeClue: { ...active, wrong: [...active.wrong, playerId] },
            };
          }),

        closeClue: (resolved) =>
          update((s) => {
            const active = s.activeClue;
            if (!active) return null;
            if (!resolved && active.wrong.length === 0 && !active.revealed) return { activeClue: null };
            const ref = { round: active.round, category: active.category, row: active.row };
            return {
              ...record(s, "skip", null, 0, ref, active.revealed),
              answered: [...s.answered, clueKey(ref)],
              activeClue: null,
            };
          }),

        adjustScore: (playerId, delta) => update((s) => (delta === 0 ? null : record(s, "manual", playerId, delta))),

        undo: () => update(undoLast),

        goToFinal: () => update(() => ({ phase: "final", activeClue: null })),

        backToBoard: () => update(() => ({ phase: "board" })),

        setFinalStage: (stage) => update((s) => ({ final: { ...s.final, stage } })),

        setWager: (playerId, wager) =>
          update((s) => {
            const player = s.players.find((p) => p.id === playerId);
            if (!player) return null;
            const wagers =
              wager === null
                ? omit(s.final.wagers, playerId)
                : { ...s.final.wagers, [playerId]: clampWager(wager, player.score) };
            return { final: { ...s.final, wagers } };
          }),

        scoreFinal: (playerId, correct, deductOnWrong) =>
          update((s) => {
            const player = s.players.find((p) => p.id === playerId);
            if (!player || playerId in s.final.results) return null;
            const wager = clampWager(s.final.wagers[playerId] ?? 0, player.score);
            return {
              ...record(s, "final", playerId, finalDelta(wager, correct, deductOnWrong)),
              final: { ...s.final, results: { ...s.final.results, [playerId]: correct } },
            };
          }),

        finish: () => update(() => ({ phase: "results", activeClue: null })),
      };
    },
    { name: "jeopardy-session", version: 3, migrate: () => ({ session: null }) },
  ),
);

export function useSession(): Session {
  const session = useGame((s) => s.session);
  if (!session) throw new Error("useSession used without an active session");
  return session;
}
