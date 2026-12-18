export type MediaKind = "image" | "video" | "audio" | "youtube";

export interface Media {
  kind: MediaKind;
  url: string;
}

export interface Clue {
  prompt: string;
  answer: string;
  value: number;
  double: boolean;
  media?: Media;
}

export interface Category {
  name: string;
  clues: Clue[];
}

export interface BoardRound {
  name: string;
  categories: Category[];
}

export interface FinalClue {
  category: string;
  prompt: string;
  answer: string;
  media?: Media;
}

export interface Game {
  id: string;
  name: string;
  createdAt: string;
  rounds: [BoardRound, BoardRound];
  final: FinalClue;
}

export type GameDraft = Omit<Game, "id" | "createdAt"> & { id?: string };

export interface StoredQuestion {
  question: string;
  answer: string;
  value: number;
  attachment?: string;
  attachment_type?: string;
  double?: boolean;
}

export interface StoredBoardRound {
  name: string;
  categories: { name: string; questions: StoredQuestion[] }[];
}

export interface StoredFinalRound {
  name: string;
  category: string;
  question: string;
  answer: string;
  attachment?: string;
  attachment_type?: string;
}

export type StoredRounds = [StoredBoardRound, StoredBoardRound, StoredFinalRound];

export interface GameRow {
  id: string;
  name: string;
  created_at: string;
  rounds: unknown;
}

export interface Player {
  id: string;
  name: string;
  score: number;
}

export type RoundIndex = 0 | 1;

export interface ClueRef {
  round: RoundIndex;
  category: number;
  row: number;
}

export interface ActiveClue extends ClueRef {
  revealed: boolean;
  splashSeen: boolean;
  wrong: string[];
}

export type ScoreEventKind = "correct" | "wrong" | "skip" | "final" | "manual";

export interface ScoreEvent {
  id: string;
  kind: ScoreEventKind;
  playerId: string | null;
  delta: number;
  clue?: ClueRef;
  revealed?: boolean;
}

export type FinalStage = "category" | "wagers" | "clue" | "answer";

export interface FinalState {
  stage: FinalStage;
  wagers: Record<string, number>;
  results: Record<string, boolean>;
}

export type Phase = "setup" | "board" | "final" | "results";

export interface Session {
  source: Game;
  game: Game;
  phase: Phase;
  players: Player[];
  round: RoundIndex;
  answered: string[];
  activeClue: ActiveClue | null;
  history: ScoreEvent[];
  final: FinalState;
}
