import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { GameDraft } from "../../game/types";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { TextArea } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { exportJson, parseImport, roundProgress, type ImportedGame } from "./draft";

const EXAMPLE = `[
  {
    "name": "Round 1",
    "categories": [
      {
        "name": "Movies",
        "questions": [
          { "question": "Jack and Rose meet on this ship", "answer": "Titanic", "value": 100 },
          { "question": "", "answer": "Eiffel Tower", "value": 200,
            "attachment": "https://example.com/tower.jpg", "attachment_type": "image",
            "double": true }
        ]
      }
    ]
  },
  { "name": "Round 2", "categories": [] },
  { "name": "Final Round", "category": "Space",
    "question": "The only planet not named after a god", "answer": "Earth" }
]`;

const AI_PROMPT = `Write a Jeopardy game as JSON: an array of 3 objects.
Items 1 and 2 are board rounds: { "name": "Round 1" | "Round 2", "categories": [...] } with exactly 6 categories, each { "name", "questions": [5 items] }.
Each question is { "question", "answer", "value" } with values 100, 200, 300, 400, 500 in Round 1 and 200, 400, 600, 800, 1000 in Round 2, easiest first.
Optional per question: "attachment" (image, video, audio or YouTube URL), "attachment_type" ("image" | "video" | "audio" | "youtube") and "double": true (mark one per round).
Item 3 is { "name": "Final Round", "category", "question", "answer" }.
Reply with the JSON only. Theme: `;

function slug(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "jeopardy-game"
  );
}

function useFlash(): [string | null, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = (next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), 2200);
  };
  return [message, flash];
}

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="panel flex flex-col gap-4 rounded-2xl p-5">
      <div>
        <h2 className="font-display text-2xl tracking-wide uppercase">{title}</h2>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function filledSummary(game: Pick<GameDraft, "rounds">): string {
  const [a, b] = game.rounds.map(roundProgress);
  return `${a.filled + b.filled} of ${a.total + b.total} board clues filled`;
}

export function JsonPanel({ draft, onImport }: { draft: GameDraft; onImport: (game: ImportedGame) => void }) {
  const exported = useMemo(() => exportJson(draft), [draft]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<ImportedGame | null>(null);
  const [notice, flash] = useFlash();
  const fileInput = useRef<HTMLInputElement>(null);

  const copy = async (value: string, done: string) => {
    try {
      await navigator.clipboard.writeText(value);
      flash(done);
    } catch {
      flash("Couldn't reach the clipboard");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([exported], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug(draft.name)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash("Downloaded");
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
    setError(null);
  };

  const review = () => {
    const result = parseImport(text);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setError(null);
    setIncoming(result.game);
  };

  const confirm = () => {
    if (!incoming) return;
    onImport(incoming);
    setIncoming(null);
    setText("");
    flash("Imported. Check the Round tabs.");
  };

  return (
    <div className="animate-rise grid gap-4 lg:grid-cols-2">
      <Card title="Export" subtitle="The same format the game is stored in. Handy for backups or sharing.">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={download}>
            <Icon name="download" className="size-4" />
            Download .json
          </Button>
          <Button onClick={() => void copy(exported, "Copied to clipboard")}>Copy JSON</Button>
        </div>
        <details className="rounded-lg border border-line bg-black/20">
          <summary className="cursor-pointer px-3 py-2 text-sm text-muted">Show JSON</summary>
          <pre className="max-h-80 overflow-auto px-3 pb-3 text-xs text-ink/90">{exported}</pre>
        </details>
        <div className="rounded-lg border border-line bg-black/20 p-3">
          <p className="text-sm font-semibold">Writing questions with an AI?</p>
          <p className="mb-2 text-sm text-muted">Copy this prompt, add your theme, then paste the reply into Import.</p>
          <Button size="sm" onClick={() => void copy(AI_PROMPT, "Prompt copied")}>
            Copy AI prompt
          </Button>
        </div>
      </Card>

      <Card title="Import" subtitle="Paste JSON or load a file. This replaces Round 1, Round 2 and Final.">
        <TextArea
          rows={10}
          value={text}
          spellCheck={false}
          placeholder="Paste JSON here"
          onChange={(e) => setText(e.target.value)}
          className="font-mono text-xs"
        />
        {error && <p className="rounded-lg bg-bad/20 px-3 py-2 text-sm text-ink">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={!text.trim()} onClick={review}>
            Import
          </Button>
          <Button onClick={() => fileInput.current?.click()}>
            <Icon name="upload" className="size-4" />
            Load file
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              void readFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <details className="rounded-lg border border-line bg-black/20">
          <summary className="cursor-pointer px-3 py-2 text-sm text-muted">Example format</summary>
          <pre className="overflow-auto px-3 pb-3 text-xs text-ink/90">{EXAMPLE}</pre>
        </details>
      </Card>

      {notice && (
        <p
          role="status"
          className="animate-pop-in fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink shadow-lg"
        >
          {notice}
        </p>
      )}

      {incoming && (
        <Dialog open onClose={() => setIncoming(null)} label="Replace questions" className="max-w-md p-6">
          <h2 className="font-display text-2xl tracking-wide uppercase">Replace all questions?</h2>
          <p className="mt-2 text-sm text-muted">
            Your current rounds and Final ({filledSummary(draft)}) will be replaced by the import (
            {filledSummary(incoming)}).
            {!draft.name.trim() && incoming.name?.trim() ? ` The game will be named “${incoming.name.trim()}”.` : ""}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIncoming(null)}>
              Cancel
            </Button>
            <Button variant="bad" onClick={confirm}>
              Replace
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
