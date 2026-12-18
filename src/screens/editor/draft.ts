import { parseRounds, serializeRounds } from "../../game/normalize";
import { finalComplete } from "../../game/rules";
import type { BoardRound, Clue, ClueRef, FinalClue, GameDraft, RoundIndex } from "../../game/types";

export type EditorTab = RoundIndex | "final" | "json";

export type ClueStatus = "empty" | "partial" | "done";

export type ImportedGame = Pick<GameDraft, "rounds" | "final"> & {
  name?: string;
};

export type ProblemTarget =
  | { kind: "name" }
  | { kind: "round"; round: RoundIndex }
  | { kind: "category"; round: RoundIndex; category: number }
  | { kind: "clue"; ref: ClueRef }
  | { kind: "final" };

function updateRound(draft: GameDraft, index: RoundIndex, update: (round: BoardRound) => BoardRound): GameDraft {
  const [first, second] = draft.rounds;
  return {
    ...draft,
    rounds: index === 0 ? [update(first), second] : [first, update(second)],
  };
}

export function updateClue(draft: GameDraft, ref: ClueRef, patch: Partial<Clue>): GameDraft {
  return updateRound(draft, ref.round, (round) => ({
    ...round,
    categories: round.categories.map((category, c) =>
      c === ref.category
        ? {
            ...category,
            clues: category.clues.map((clue, q) => (q === ref.row ? { ...clue, ...patch } : clue)),
          }
        : category,
    ),
  }));
}

export function renameCategory(draft: GameDraft, round: RoundIndex, category: number, name: string): GameDraft {
  return updateRound(draft, round, (current) => ({
    ...current,
    categories: current.categories.map((item, c) => (c === category ? { ...item, name } : item)),
  }));
}

export function updateFinal(draft: GameDraft, patch: Partial<FinalClue>): GameDraft {
  return { ...draft, final: { ...draft.final, ...patch } };
}

export function clueStatus(clue: Clue): ClueStatus {
  const hasPrompt = clue.prompt.trim() !== "" || clue.media !== undefined;
  const hasAnswer = clue.answer.trim() !== "";
  if (hasPrompt && hasAnswer) return "done";
  return hasPrompt || hasAnswer ? "partial" : "empty";
}

export function roundProgress(round: BoardRound): {
  filled: number;
  total: number;
} {
  const clues = round.categories.flatMap((category) => category.clues);
  return {
    filled: clues.filter((clue) => clueStatus(clue) === "done").length,
    total: clues.length,
  };
}

export function draftProgress(draft: GameDraft): {
  filled: number;
  total: number;
} {
  const [a, b] = draft.rounds.map(roundProgress);
  return {
    filled: a.filled + b.filled + (finalComplete(draft.final) ? 1 : 0),
    total: a.total + b.total + 1,
  };
}

export function doubleCount(round: BoardRound): number {
  return round.categories.reduce((sum, category) => sum + category.clues.filter((clue) => clue.double).length, 0);
}

function clueRefs(draft: GameDraft): ClueRef[] {
  return draft.rounds.flatMap((round, r) =>
    round.categories.flatMap((category, c) =>
      category.clues.map((_, q) => ({
        round: r as RoundIndex,
        category: c,
        row: q,
      })),
    ),
  );
}

export function clueAt(draft: GameDraft, ref: ClueRef, offset: number): ClueRef | null {
  const refs = clueRefs(draft);
  const index = refs.findIndex(
    (item) => item.round === ref.round && item.category === ref.category && item.row === ref.row,
  );
  return index < 0 ? null : (refs[index + offset] ?? null);
}

export function cluePosition(draft: GameDraft, ref: ClueRef): { index: number; total: number } {
  const round = draft.rounds[ref.round];
  const before = round.categories.slice(0, ref.category).reduce((sum, category) => sum + category.clues.length, 0);
  return { index: before + ref.row + 1, total: roundProgress(round).total };
}

export function categoryInputId(round: RoundIndex, category: number): string {
  return `editor-category-${round}-${category}`;
}

export function parseProblemPath(path: string): ProblemTarget | null {
  if (path === "name") return { kind: "name" };
  if (path === "final") return { kind: "final" };
  const match = path.match(/^r([01])(?:c(\d+))?(?:q(\d+))?$/);
  if (!match) return null;
  const round = Number(match[1]) as RoundIndex;
  if (match[2] === undefined) return { kind: "round", round };
  const category = Number(match[2]);
  if (match[3] === undefined) return { kind: "category", round, category };
  return { kind: "clue", ref: { round, category, row: Number(match[3]) } };
}

export function draftKey(id: string | undefined): string {
  return `jeopardy-draft-${id ?? "new"}`;
}

function snapshot(draft: GameDraft): string {
  return JSON.stringify({ name: draft.name, rounds: serializeRounds(draft) });
}

export function sameContent(a: GameDraft, b: GameDraft): boolean {
  return snapshot(a) === snapshot(b);
}

export function writeStoredDraft(key: string, draft: GameDraft): boolean {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        savedAt: Date.now(),
        name: draft.name,
        rounds: serializeRounds(draft),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearStoredDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface StoredDraft {
  savedAt: number;
  draft: GameDraft;
}

export function readStoredDraft(key: string, id: string | undefined): StoredDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || typeof data.name !== "string" || !Array.isArray(data.rounds)) return null;
    return {
      savedAt: typeof data.savedAt === "number" ? data.savedAt : Date.now(),
      draft: { id, name: data.name, ...parseRounds(data.rounds) },
    };
  } catch {
    return null;
  }
}

export function exportJson(draft: GameDraft): string {
  return JSON.stringify(serializeRounds(draft), null, 2);
}

export function parseImport(text: string): { game: ImportedGame } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return {
      error: `That isn't valid JSON: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
  const rounds = isRecord(data) ? data.rounds : data;
  if (!Array.isArray(rounds) || rounds.length < 2) {
    return {
      error: "Expected an array of rounds: Round 1, Round 2 and the Final round.",
    };
  }
  const parsed = parseRounds(rounds);
  if (parsed.rounds.every((round) => round.categories.length === 0)) {
    return {
      error: 'No categories found. Each round needs a "categories" array.',
    };
  }
  const name = isRecord(data) && typeof data.name === "string" ? data.name : undefined;
  return { game: { ...parsed, name } };
}
