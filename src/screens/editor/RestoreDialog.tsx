import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { draftProgress, type StoredDraft } from "./draft";

export function RestoreDialog({
  stored,
  onRestore,
  onDiscard,
}: {
  stored: StoredDraft;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  const { filled, total } = draftProgress(stored.draft);
  return (
    <Dialog open dismissable={false} onClose={onDiscard} label="Restore unsaved draft" className="max-w-md p-6">
      <h2 className="font-display text-2xl tracking-wide uppercase">Pick up where you left off?</h2>
      <p className="mt-2 text-sm text-muted">
        There are unsaved changes
        {stored.draft.name.trim() ? ` to “${stored.draft.name.trim()}”` : ""} from{" "}
        {new Date(stored.savedAt).toLocaleString()} with {filled} / {total} clues filled.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onDiscard}>
          Discard
        </Button>
        <Button variant="primary" onClick={onRestore}>
          Restore draft
        </Button>
      </div>
    </Dialog>
  );
}
