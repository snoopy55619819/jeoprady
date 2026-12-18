import type { DraftProblem } from "../../game/normalize";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { Icon } from "../../ui/Icon";

export function ProblemsDialog({
  problems,
  canSaveAnyway,
  onJump,
  onSaveAnyway,
  onClose,
}: {
  problems: DraftProblem[];
  canSaveAnyway: boolean;
  onJump: (path: string) => void;
  onSaveAnyway: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onClose={onClose} label="Game is not finished" className="flex max-w-lg flex-col">
      <header className="border-b border-line px-5 py-4">
        <h2 className="font-display text-2xl tracking-wide uppercase">Not quite ready</h2>
        <p className="text-sm text-muted">
          {problems.length} {problems.length === 1 ? "thing needs" : "things need"} attention. Click one to jump to it.
        </p>
      </header>
      <ul className="max-h-[50vh] overflow-y-auto p-2">
        {problems.map((problem, i) => (
          <li key={`${problem.path}-${i}`}>
            <button
              type="button"
              onClick={() => onJump(problem.path)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
              <span className="flex-1">{problem.message}</span>
              <Icon name="arrowRight" className="size-4 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
        {!canSaveAnyway && <p className="mr-auto text-xs text-muted">Name the game to save it unfinished.</p>}
        <Button variant="ghost" onClick={onClose}>
          Keep editing
        </Button>
        <Button variant="primary" disabled={!canSaveAnyway} onClick={onSaveAnyway}>
          Save anyway
        </Button>
      </footer>
    </Dialog>
  );
}
