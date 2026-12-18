import { beforeEach, describe, expect, it } from "vitest";
import { blankDraft, detectMediaKind, parseGameRow, serializeRounds, validateDraft } from "./normalize";
import { clampWager, cluesLeft, finalDelta, standings, wrongDelta } from "./rules";
import { useGame, withSurpriseDoubles } from "./store";
import type { Game, GameRow } from "./types";

function legacyRow(): GameRow {
  const questions = (values: number[]) => values.map((value, i) => ({ question: `Q${i}`, answer: `A${i}`, value }));
  return {
    id: "g1",
    name: "Legacy",
    created_at: "2025-06-06T00:00:00Z",
    rounds: [
      {
        name: "Round 1",
        categories: [
          {
            name: "Cat",
            questions: [
              ...questions([200, 400]),
              { question: "", answer: "Pic", value: 600, attachment: "https://x.co/a.PNG", attachment_type: "image" },
            ],
          },
          { name: "Cat 2", questions: questions([200, 400, 600]) },
        ],
      },
      {
        name: "Round 2",
        categories: [{ name: "R2", questions: [{ question: "q", answer: "a", value: 0, double: true }] }],
      },
      { name: "Final Round", category: "Leaders", question: "Who?", answer: "Mandela" },
    ],
  };
}

describe("normalize", () => {
  it("parses legacy rows, keeps stored values, and falls back to round defaults", () => {
    const game = parseGameRow(legacyRow());
    expect(game.rounds[0].categories[0].clues.map((c) => c.value)).toEqual([200, 400, 600]);
    expect(game.rounds[0].categories[0].clues[2].media).toEqual({ kind: "image", url: "https://x.co/a.PNG" });
    expect(game.rounds[1].categories[0].clues[0]).toMatchObject({ value: 200, double: true });
    expect(game.final).toEqual({ category: "Leaders", prompt: "Who?", answer: "Mandela", media: undefined });
  });

  it("round-trips through the stored format", () => {
    const game = parseGameRow(legacyRow());
    const again = parseGameRow({ ...legacyRow(), rounds: serializeRounds(game) });
    expect(again).toEqual(game);
  });

  it("does not write double: false or empty media", () => {
    const stored = serializeRounds(blankDraft());
    expect(Object.keys(stored[0].categories[0].questions[0]).sort()).toEqual(["answer", "question", "value"]);
  });

  it("tolerates garbage", () => {
    const game = parseGameRow({ id: "x", name: "Bad", created_at: "", rounds: "nope" });
    expect(game.rounds[0].categories).toEqual([]);
    expect(game.final.category).toBe("");
  });

  it("detects media kinds from URLs", () => {
    expect(detectMediaKind("https://youtu.be/dQw4w9WgXcQ")).toBe("youtube");
    expect(detectMediaKind("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3")).toBe("youtube");
    expect(detectMediaKind("https://x.co/clip.MP4?token=1")).toBe("video");
    expect(detectMediaKind("https://x.co/song.mp3")).toBe("audio");
    expect(detectMediaKind("https://i.ibb.co/abc/pic")).toBe("image");
  });

  it("validates drafts", () => {
    const draft = blankDraft();
    expect(validateDraft(draft).length).toBe(1 + 12 + 60 * 2 + 3);
    draft.rounds[0].categories[0].clues[0].value = 0;
    expect(validateDraft(draft).some((p) => p.message.includes("value must be more than 0"))).toBe(true);
  });
});

describe("rules", () => {
  const clue = { prompt: "p", answer: "a", value: 400, double: false };

  it("only deducts on wrong answers when enabled, doubling for double clues", () => {
    expect(wrongDelta(clue, false)).toBe(0);
    expect(wrongDelta(clue, true)).toBe(-400);
    expect(wrongDelta({ ...clue, double: true }, true)).toBe(-800);
  });

  it("caps wagers at what the player has", () => {
    expect(clampWager(500, 300)).toBe(300);
    expect(clampWager(-5, 300)).toBe(0);
    expect(clampWager(100, -200)).toBe(0);
    expect(clampWager(Number.NaN, 300)).toBe(0);
    expect(clampWager(12.7, 300)).toBe(12);
  });

  it("scores final answers", () => {
    expect(finalDelta(300, true, false)).toBe(300);
    expect(finalDelta(300, false, false)).toBe(0);
    expect(finalDelta(300, false, true)).toBe(-300);
  });

  it("ranks ties together", () => {
    const ranks = standings([
      { id: "a", name: "A", score: 100 },
      { id: "b", name: "B", score: 300 },
      { id: "c", name: "C", score: 300 },
    ]).map((s) => [s.player.id, s.rank]);
    expect(ranks).toEqual([
      ["b", 1],
      ["c", 1],
      ["a", 3],
    ]);
  });
});

describe("store", () => {
  let game: Game;
  const s = () => useGame.getState();
  const session = () => s().session!;
  const ids = () => session().players.map((p) => p.id);

  beforeEach(() => {
    game = parseGameRow(legacyRow());
    s().start(game, ["Ann", "Ben", " ", "Cat", "Dan", "Eve", "Fay"]);
    s().beginPlay(false);
  });

  it("starts with up to five named players", () => {
    expect(session().players.map((p) => p.name)).toEqual(["Ann", "Ben", "Cat", "Dan", "Eve"]);
    s().addPlayer("Extra");
    expect(session().players).toHaveLength(5);
  });

  it("never removes the last player", () => {
    for (const id of ids()) s().removePlayer(id);
    expect(session().players).toHaveLength(1);
  });

  it("awards points and closes the clue on a correct answer", () => {
    s().openClue({ round: 0, category: 0, row: 1 });
    s().markCorrect(ids()[0]);
    expect(session().players[0].score).toBe(400);
    expect(session().activeClue).toBeNull();
    expect(session().answered).toEqual(["0-0-1"]);
    s().openClue({ round: 0, category: 0, row: 1 });
    expect(session().activeClue).toBeNull();
  });

  it("lets several players miss before someone gets it, deducting only when enabled", () => {
    const [a, b, c] = ids();
    s().openClue({ round: 0, category: 0, row: 0 });
    s().markWrong(a, false);
    s().markWrong(b, true);
    s().markWrong(b, true);
    s().markCorrect(b);
    expect(session().activeClue?.wrong).toEqual([a, b]);
    s().markCorrect(c);
    expect(
      session()
        .players.slice(0, 3)
        .map((p) => p.score),
    ).toEqual([0, -200, 200]);
  });

  it("doubles double-points clues", () => {
    s().openClue({ round: 1, category: 0, row: 0 });
    s().markCorrect(ids()[0]);
    expect(session().players[0].score).toBe(400);
  });

  it("returns an untouched clue to the board on cancel, but not a touched one", () => {
    s().openClue({ round: 0, category: 1, row: 0 });
    s().closeClue(false);
    expect(session().answered).toEqual([]);
    s().openClue({ round: 0, category: 1, row: 0 });
    s().markWrong(ids()[0], false);
    s().closeClue(false);
    expect(session().answered).toEqual(["0-1-0"]);
  });

  it("undo of a correct answer reopens the clue with earlier misses kept", () => {
    const [a, b] = ids();
    s().openClue({ round: 0, category: 0, row: 2 });
    s().markWrong(a, false);
    s().markCorrect(b);
    s().undo();
    expect(session().players[1].score).toBe(0);
    expect(session().answered).toEqual([]);
    expect(session().activeClue).toMatchObject({ round: 0, category: 0, row: 2, revealed: false, wrong: [a] });
    expect(cluesLeft(game, 0, session().answered)).toBe(6);
  });

  it("nobody-got-it is undoable and does not touch scores", () => {
    s().adjustScore(ids()[0], 300);
    s().openClue({ round: 0, category: 1, row: 1 });
    s().closeClue(true);
    expect(session().answered).toEqual(["0-1-1"]);
    s().undo();
    expect(session().players[0].score).toBe(300);
    expect(session().answered).toEqual([]);
    expect(session().activeClue).toMatchObject({ category: 1, row: 1 });
  });

  it("keeps a revealed clue off the board when the host backs out", () => {
    s().openClue({ round: 0, category: 1, row: 2 });
    s().revealAnswer();
    s().closeClue(false);
    expect(session().answered).toEqual(["0-1-2"]);
  });

  it("undo restores whether the answer was showing", () => {
    s().openClue({ round: 0, category: 1, row: 1 });
    s().markWrong(ids()[0], false);
    s().closeClue(false);
    s().undo();
    expect(session().activeClue).toMatchObject({ row: 1, revealed: false, wrong: [ids()[0]] });
  });

  it("does not open a second clue over an active one", () => {
    s().openClue({ round: 0, category: 0, row: 0 });
    s().openClue({ round: 0, category: 1, row: 0 });
    expect(session().activeClue).toMatchObject({ category: 0, row: 0 });
  });

  it("undo of a wrong answer while the clue is open lets that player answer again", () => {
    const [a] = ids();
    s().openClue({ round: 0, category: 0, row: 0 });
    s().markWrong(a, true);
    s().undo();
    expect(session().activeClue?.wrong).toEqual([]);
    expect(session().players[0].score).toBe(0);
  });

  it("clamps final wagers and scores each player once", () => {
    const [a, b] = ids();
    s().adjustScore(a, 500);
    s().setWager(a, 9999);
    s().setWager(b, 100);
    expect(session().final.wagers).toEqual({ [a]: 500, [b]: 0 });
    s().adjustScore(a, -200);
    s().scoreFinal(a, true, false);
    s().scoreFinal(a, true, false);
    s().scoreFinal(b, false, true);
    expect(session().players[0].score).toBe(600);
    expect(session().final.results).toEqual({ [a]: true, [b]: false });
    s().undo();
    expect(session().final.results).toEqual({ [a]: true });
  });

  it("removing a player drops their history and wagers", () => {
    const [a, b] = ids();
    s().adjustScore(a, 100);
    s().setWager(a, 50);
    s().removePlayer(a);
    expect(session().history).toEqual([]);
    expect(session().final.wagers).toEqual({});
    expect(ids()[0]).toBe(b);
  });
});

describe("surprise doubles", () => {
  it("adds one double to each round without any, never on the cheapest row", () => {
    const game = parseGameRow(legacyRow());
    const result = withSurpriseDoubles(game, () => 0);
    const r1 = result.rounds[0].categories.flatMap((c) => c.clues);
    expect(r1.filter((c) => c.double)).toHaveLength(1);
    expect(result.rounds[0].categories[0].clues[1].double).toBe(true);
    expect(result.rounds[1]).toBe(game.rounds[1]);
    expect(game.rounds[0].categories[0].clues[1].double).toBe(false);
  });

  it("is used by beginPlay and reset by play-again from the source", () => {
    const game = parseGameRow(legacyRow());
    useGame.getState().start(game, ["A"]);
    useGame.getState().beginPlay(true);
    const session = useGame.getState().session!;
    expect(session.source).toBe(game);
    expect(session.game.rounds[0].categories.flatMap((c) => c.clues).some((c) => c.double)).toBe(true);
  });
});
