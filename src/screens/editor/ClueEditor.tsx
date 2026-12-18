import { useEffect, useRef, type KeyboardEvent } from "react";
import { formatMoney, getClue } from "../../game/rules";
import type { Clue, ClueRef, GameDraft } from "../../game/types";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { Switch, TextArea, TextInput } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { clueAt, cluePosition } from "./draft";
import { FieldLabel } from "./FieldLabel";
import { MediaField } from "./MediaField";

const isModEnter = (e: KeyboardEvent) => e.key === "Enter" && (e.metaKey || e.ctrlKey);

export function ClueEditor({
  draft,
  at,
  onChange,
  onNavigate,
  onClose,
}: {
  draft: GameDraft;
  at: ClueRef;
  onChange: (patch: Partial<Clue>) => void;
  onNavigate: (ref: ClueRef) => void;
  onClose: () => void;
}) {
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const { round, category, row } = at;

  useEffect(() => {
    promptRef.current?.focus();
  }, [round, category, row]);

  const clue = getClue(draft, at);
  if (!clue) return null;

  const roundName = draft.rounds[round].name;
  const categoryName = draft.rounds[round].categories[category].name.trim() || `Category ${category + 1}`;
  const previous = clueAt(draft, at, -1);
  const next = clueAt(draft, at, 1);
  const position = cluePosition(draft, at);
  const goNext = () => (next ? onNavigate(next) : onClose());
  const valueValid = clue.value > 0;

  return (
    <Dialog
      open
      onClose={onClose}
      label={`${roundName}, ${categoryName}, ${formatMoney(clue.value)}`}
      className="max-w-4xl"
    >
      <div
        onKeyDown={(e) => {
          if (!isModEnter(e)) return;
          e.preventDefault();
          goNext();
        }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              {roundName} · clue {position.index} of {position.total}
            </p>
            <h2 className="truncate font-display text-2xl tracking-wide uppercase">
              {categoryName} <span className="tile-ink">{formatMoney(clue.value)}</span>
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </Button>
        </header>

        <div className="grid gap-6 p-5 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <FieldLabel label="Clue">
              {(id) => (
                <TextArea
                  id={id}
                  ref={promptRef}
                  rows={4}
                  value={clue.prompt}
                  placeholder="What the players see"
                  onChange={(e) => onChange({ prompt: e.target.value })}
                />
              )}
            </FieldLabel>
            <FieldLabel label="Answer" aside={<span className="normal-case tracking-normal">Enter: next clue</span>}>
              {(id) => (
                <TextInput
                  id={id}
                  value={clue.answer}
                  placeholder="What is…?"
                  onChange={(e) => onChange({ answer: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || e.metaKey || e.ctrlKey) return;
                    e.preventDefault();
                    if (e.shiftKey) {
                      if (previous) onNavigate(previous);
                    } else {
                      goNext();
                    }
                  }}
                />
              )}
            </FieldLabel>
            <div className="flex items-end gap-4">
              <FieldLabel label="Value">
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    step={100}
                    required
                    aria-invalid={!valueValid}
                    value={clue.value || ""}
                    onChange={(e) =>
                      onChange({
                        value: Math.max(0, Math.round(Number(e.target.value))) || 0,
                      })
                    }
                    className={`w-28 ${valueValid ? "" : "border-bad focus:border-bad focus:ring-bad/40"}`}
                  />
                )}
              </FieldLabel>
              <div className="flex-1">
                <Switch
                  checked={clue.double}
                  onChange={(double) => onChange({ double })}
                  label="Double points"
                  hint={valueValid ? `Worth ${formatMoney(clue.value * 2)} when answered` : "Set a value above $0"}
                />
              </div>
            </div>
          </div>
          <MediaField media={clue.media} onChange={(media) => onChange({ media })} />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
          <Button variant="secondary" disabled={!previous} onClick={() => previous && onNavigate(previous)}>
            <Icon name="arrowLeft" className="size-4" />
            Previous
          </Button>
          <p className="hidden text-xs text-muted sm:block">
            Shift+Enter in Answer goes back · Ctrl/⌘+Enter next · Esc closes
          </p>
          <Button variant="primary" onClick={goNext}>
            {next ? "Next" : "Done"}
            <Icon name={next ? "arrowRight" : "check"} className="size-4" />
          </Button>
        </footer>
      </div>
    </Dialog>
  );
}
