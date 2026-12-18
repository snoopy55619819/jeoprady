import type {
  BoardRound,
  Category,
  Clue,
  FinalClue,
  Game,
  GameDraft,
  GameRow,
  Media,
  MediaKind,
  StoredBoardRound,
  StoredFinalRound,
  StoredQuestion,
  StoredRounds,
} from "./types";

const CATEGORY_COUNT = 6;
const ROUND_VALUES: [number[], number[]] = [
  [100, 200, 300, 400, 500],
  [200, 400, 600, 800, 1000],
];
const ROUND_NAMES: [string, string] = ["Round 1", "Round 2"];
const FINAL_NAME = "Final Round";

export const MEDIA_KINDS: MediaKind[] = ["image", "video", "audio", "youtube"];

const YOUTUBE_ID = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/;

export function youtubeId(url: string): string | null {
  return url.match(YOUTUBE_ID)?.[1] ?? null;
}

export function detectMediaKind(url: string): MediaKind {
  if (youtubeId(url)) return "youtube";
  const path = url.split(/[?#]/)[0].toLowerCase();
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(path)) return "video";
  if (/\.(mp3|wav|ogg|oga|m4a|aac|flac)$/.test(path)) return "audio";
  return "image";
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toMedia(url: unknown, type: unknown): Media | undefined {
  const href = str(url).trim();
  if (!href) return undefined;
  const declared = str(type).toLowerCase() as MediaKind;
  const detected = detectMediaKind(href);
  const kind = detected === "youtube" ? "youtube" : MEDIA_KINDS.includes(declared) ? declared : detected;
  return { kind, url: href };
}

function toClue(raw: unknown, fallbackValue: number): Clue {
  const q = (raw ?? {}) as Partial<StoredQuestion>;
  const value = typeof q.value === "number" && q.value > 0 ? q.value : fallbackValue;
  return {
    prompt: str(q.question),
    answer: str(q.answer),
    value,
    double: q.double === true,
    media: toMedia(q.attachment, q.attachment_type),
  };
}

function toBoardRound(raw: unknown, index: 0 | 1): BoardRound {
  const r = (raw ?? {}) as Partial<StoredBoardRound>;
  const categories: Category[] = Array.isArray(r.categories)
    ? r.categories.map((c) => ({
        name: str(c?.name),
        clues: Array.isArray(c?.questions) ? c.questions.map((q, i) => toClue(q, ROUND_VALUES[index][i] ?? 0)) : [],
      }))
    : [];
  return { name: str(r.name) || ROUND_NAMES[index], categories };
}

function toFinal(raw: unknown): FinalClue {
  const f = (raw ?? {}) as Partial<StoredFinalRound>;
  return {
    category: str(f.category),
    prompt: str(f.question),
    answer: str(f.answer),
    media: toMedia(f.attachment, f.attachment_type),
  };
}

export function parseRounds(rounds: unknown): Pick<Game, "rounds" | "final"> {
  const list = Array.isArray(rounds) ? rounds : [];
  return {
    rounds: [toBoardRound(list[0], 0), toBoardRound(list[1], 1)],
    final: toFinal(list[2]),
  };
}

export function parseGameRow(row: GameRow): Game {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    ...parseRounds(row.rounds),
  };
}

function storeMedia(media: Media | undefined) {
  return media ? { attachment: media.url, attachment_type: media.kind } : {};
}

function storeClue(clue: Clue): StoredQuestion {
  return {
    question: clue.prompt,
    answer: clue.answer,
    value: clue.value,
    ...storeMedia(clue.media),
    ...(clue.double ? { double: true } : {}),
  };
}

export function serializeRounds(game: Pick<GameDraft, "rounds" | "final">): StoredRounds {
  const [r1, r2] = game.rounds.map((round) => ({
    name: round.name,
    categories: round.categories.map((c) => ({
      name: c.name,
      questions: c.clues.map(storeClue),
    })),
  }));
  return [
    r1,
    r2,
    {
      name: FINAL_NAME,
      category: game.final.category,
      question: game.final.prompt,
      answer: game.final.answer,
      ...storeMedia(game.final.media),
    },
  ];
}

export function blankDraft(): GameDraft {
  const round = (index: 0 | 1): BoardRound => ({
    name: ROUND_NAMES[index],
    categories: Array.from({ length: CATEGORY_COUNT }, () => ({
      name: "",
      clues: ROUND_VALUES[index].map((value) => ({
        prompt: "",
        answer: "",
        value,
        double: false,
      })),
    })),
  });
  return {
    name: "",
    rounds: [round(0), round(1)],
    final: { category: "", prompt: "", answer: "" },
  };
}

export interface DraftProblem {
  path: string;
  message: string;
}

export function validateDraft(draft: GameDraft): DraftProblem[] {
  const problems: DraftProblem[] = [];
  if (!draft.name.trim()) problems.push({ path: "name", message: "Give the game a name" });
  draft.rounds.forEach((round, r) => {
    if (round.categories.length === 0) {
      problems.push({ path: `r${r}`, message: `${round.name} has no categories` });
    }
    round.categories.forEach((category, c) => {
      if (!category.name.trim()) {
        problems.push({ path: `r${r}c${c}`, message: `${round.name}: category ${c + 1} needs a name` });
      }
      category.clues.forEach((clue, q) => {
        const where = `${round.name}, ${category.name.trim() || `category ${c + 1}`}, $${clue.value}`;
        if (!clue.prompt.trim() && !clue.media) {
          problems.push({ path: `r${r}c${c}q${q}`, message: `${where}: clue is empty` });
        }
        if (!clue.answer.trim()) {
          problems.push({ path: `r${r}c${c}q${q}`, message: `${where}: answer is empty` });
        }
        if (!(clue.value > 0)) {
          problems.push({ path: `r${r}c${c}q${q}`, message: `${where}: value must be more than 0` });
        }
      });
    });
  });
  if (!draft.final.category.trim()) {
    problems.push({ path: "final", message: "Final Jeopardy needs a category" });
  }
  if (!draft.final.prompt.trim() && !draft.final.media) {
    problems.push({ path: "final", message: "Final Jeopardy needs a clue" });
  }
  if (!draft.final.answer.trim()) {
    problems.push({ path: "final", message: "Final Jeopardy needs an answer" });
  }
  return problems;
}
