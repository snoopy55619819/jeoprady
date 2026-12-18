import { useEffect, useState } from "react";
import { blankDraft, validateDraft, type DraftProblem } from "../game/normalize";
import type { ClueRef, Game, GameDraft, RoundIndex } from "../game/types";
import { finalComplete } from "../game/rules";
import { saveGame } from "../lib/gamesApi";
import { useLatest } from "../lib/useLatest";
import { Button } from "../ui/Button";
import { openDialogCount } from "../ui/dialogStack";
import { TextInput } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { ClueEditor } from "./editor/ClueEditor";
import {
  categoryInputId,
  draftProgress,
  parseProblemPath,
  renameCategory,
  roundProgress,
  updateClue,
  updateFinal,
  type EditorTab,
  type ImportedGame,
} from "./editor/draft";
import { FinalForm } from "./editor/FinalForm";
import { JsonPanel } from "./editor/JsonPanel";
import { ProblemsDialog } from "./editor/ProblemsDialog";
import { RestoreDialog } from "./editor/RestoreDialog";
import { RoundGrid } from "./editor/RoundGrid";
import { useStoredDraft } from "./editor/useStoredDraft";

const NAME_INPUT_ID = "editor-name";
const ROUND_TABS: RoundIndex[] = [0, 1];

function focusSoon(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function toDraft(game: Game | undefined): GameDraft {
  return game ? { id: game.id, name: game.name, rounds: game.rounds, final: game.final } : blankDraft();
}

function Progress({ filled, total }: { filled: number; total: number }) {
  const percent = total ? Math.round((filled / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1 md:min-w-40">
      <span className="text-xs font-semibold whitespace-nowrap text-muted">
        <span className="text-ink">{filled}</span> / {total}
        <span className="hidden sm:inline"> clues filled</span>
      </span>
      <span className="hidden h-1.5 overflow-hidden rounded-full bg-white/10 md:block">
        <span
          className="block h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </span>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  detail,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  detail?: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
        active ? "bg-accent text-accent-ink shadow" : "text-muted hover:bg-white/10 hover:text-ink"
      }`}
    >
      {label}
      {detail && <span className={`text-xs ${active ? "opacity-80" : "opacity-70"}`}>{detail}</span>}
    </button>
  );
}

export function Editor({ initial, onDone }: { initial?: Game; onDone: (saved?: Game) => void }) {
  const [baseline] = useState(() => toDraft(initial));
  const [draft, setDraft] = useState(baseline);
  const storage = useStoredDraft(baseline, draft);
  const [tab, setTab] = useState<EditorTab>(0);
  const [selected, setSelected] = useState<ClueRef | null>(null);
  const selectedRef = useLatest(selected);
  const [problems, setProblems] = useState<DraftProblem[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const persist = async () => {
    setProblems(null);
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveGame(draft);
      storage.clear();
      onDone(saved);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Could not save the game");
      setSaving(false);
    }
  };

  const requestSave = () => {
    if (saving || storage.pending) return;
    setSelected(null);
    const found = validateDraft(draft);
    if (found.length > 0) setProblems(found);
    else void persist();
  };

  const saveShortcut = useLatest(requestSave);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (openDialogCount() > (selectedRef.current ? 1 : 0)) return;
        saveShortcut.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saveShortcut, selectedRef]);

  const jump = (path: string) => {
    setProblems(null);
    const target = parseProblemPath(path);
    if (!target) return;
    switch (target.kind) {
      case "name":
        focusSoon(NAME_INPUT_ID);
        break;
      case "round":
        setTab(target.round);
        break;
      case "category":
        setTab(target.round);
        focusSoon(categoryInputId(target.round, target.category));
        break;
      case "clue":
        setTab(target.ref.round);
        setSelected(target.ref);
        break;
      case "final":
        setTab("final");
        focusSoon("editor-final-category");
        break;
    }
  };

  const navigate = (ref: ClueRef) => {
    setSelected(ref);
    setTab(ref.round);
  };

  const applyImport = (game: ImportedGame) => {
    setDraft((current) => ({
      ...current,
      name: current.name.trim() ? current.name : (game.name ?? current.name),
      rounds: game.rounds,
      final: game.final,
    }));
  };

  const progress = draftProgress(draft);

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-3">
          <Button variant="ghost" onClick={() => onDone()} aria-label="Back">
            <Icon name="arrowLeft" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <TextInput
            id={NAME_INPUT_ID}
            value={draft.name}
            placeholder="Name your game"
            aria-label="Game name"
            onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))}
            className="h-11 max-w-xl flex-1 font-display text-xl tracking-wide"
          />
          <div className="ml-auto flex items-center gap-4">
            <Progress filled={progress.filled} total={progress.total} />
            <Button
              variant="primary"
              onClick={requestSave}
              disabled={saving || storage.pending !== null}
              title="Save (Ctrl/⌘+S)"
            >
              <Icon name="check" className="size-4" />
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
        <nav role="tablist" className="mx-auto flex max-w-[1500px] gap-1 overflow-x-auto px-4 pb-2">
          {ROUND_TABS.map((index) => {
            const { filled, total } = roundProgress(draft.rounds[index]);
            return (
              <TabButton
                key={index}
                active={tab === index}
                onClick={() => setTab(index)}
                label={draft.rounds[index].name}
                detail={`${filled}/${total}`}
              />
            );
          })}
          <TabButton
            active={tab === "final"}
            onClick={() => setTab("final")}
            label="Final"
            detail={finalComplete(draft.final) ? "✓" : undefined}
          />
          <TabButton active={tab === "json"} onClick={() => setTab("json")} label="JSON" />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6">
        {saveError && (
          <p
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-bad bg-bad/20 px-4 py-3 text-sm"
          >
            <Icon name="x" className="size-4 shrink-0 translate-y-0.5" />
            <span>Couldn't save: {saveError}</span>
          </p>
        )}
        {tab === "final" ? (
          <FinalForm final={draft.final} onChange={(patch) => setDraft((current) => updateFinal(current, patch))} />
        ) : tab === "json" ? (
          <JsonPanel draft={draft} onImport={applyImport} />
        ) : (
          <RoundGrid
            key={tab}
            round={draft.rounds[tab]}
            index={tab}
            onRename={(category, name) => setDraft((current) => renameCategory(current, tab, category, name))}
            onOpen={setSelected}
          />
        )}
      </main>

      {selected && (
        <ClueEditor
          draft={draft}
          at={selected}
          onChange={(patch) => setDraft((current) => updateClue(current, selected, patch))}
          onNavigate={navigate}
          onClose={() => setSelected(null)}
        />
      )}

      {problems && (
        <ProblemsDialog
          problems={problems}
          canSaveAnyway={draft.name.trim() !== ""}
          onJump={jump}
          onSaveAnyway={() => void persist()}
          onClose={() => setProblems(null)}
        />
      )}

      {storage.pending && (
        <RestoreDialog
          stored={storage.pending}
          onRestore={() => {
            if (storage.pending) setDraft(storage.pending.draft);
            storage.dismiss();
          }}
          onDiscard={storage.discard}
        />
      )}
    </div>
  );
}
