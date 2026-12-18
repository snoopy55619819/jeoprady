import type { Clue, ClueRef, FinalClue, Game, Player, RoundIndex } from "./types";

export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 5;

export function clueKey({ round, category, row }: ClueRef): string {
  return `${round}-${category}-${row}`;
}

export function getClue(game: Pick<Game, "rounds">, ref: ClueRef): Clue | undefined {
  return game.rounds[ref.round].categories[ref.category]?.clues[ref.row];
}

export function clueWorth(clue: Clue): number {
  return clue.double ? clue.value * 2 : clue.value;
}

export function wrongDelta(clue: Clue, deductOnWrong: boolean): number {
  return deductOnWrong ? -clueWorth(clue) : 0;
}

export function maxWager(score: number): number {
  return Math.max(score, 0);
}

export function clampWager(wager: number, score: number): number {
  if (!Number.isFinite(wager)) return 0;
  return Math.min(Math.max(Math.floor(wager), 0), maxWager(score));
}

export function finalDelta(wager: number, correct: boolean, deductOnWrong: boolean): number {
  if (correct) return wager;
  return deductOnWrong ? -wager : 0;
}

function roundClueKeys(game: Game, round: RoundIndex): string[] {
  return game.rounds[round].categories.flatMap((category, c) =>
    category.clues.map((_, row) => clueKey({ round, category: c, row })),
  );
}

export function cluesLeft(game: Game, round: RoundIndex, answered: readonly string[]): number {
  const done = new Set(answered);
  return roundClueKeys(game, round).filter((key) => !done.has(key)).length;
}

export function finalComplete(final: FinalClue): boolean {
  return Boolean(final.category.trim() && (final.prompt.trim() || final.media) && final.answer.trim());
}

export function boardRows(game: Game, round: RoundIndex): number {
  return Math.max(0, ...game.rounds[round].categories.map((c) => c.clues.length));
}

export interface Standing {
  player: Player;
  rank: number;
}

export function standings(players: readonly Player[]): Standing[] {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({
    player,
    rank: sorted.findIndex((p) => p.score === player.score) + 1,
  }));
}

export function formatMoney(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(amount).toLocaleString("en-US")}`;
}
