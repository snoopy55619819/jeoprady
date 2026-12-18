import { useEffect, useState } from "react";
import type { GameDraft } from "../../game/types";
import { clearStoredDraft, draftKey, readStoredDraft, sameContent, writeStoredDraft, type StoredDraft } from "./draft";

export function useStoredDraft(baseline: GameDraft, draft: GameDraft) {
  const key = draftKey(baseline.id);
  const [pending, setPending] = useState<StoredDraft | null>(() => {
    const stored = readStoredDraft(key, baseline.id);
    return stored && !sameContent(stored.draft, baseline) ? stored : null;
  });

  useEffect(() => {
    if (pending || draft === baseline) return;
    writeStoredDraft(key, draft);
  }, [baseline, draft, key, pending]);

  return {
    pending,
    dismiss: () => setPending(null),
    discard: () => {
      clearStoredDraft(key);
      setPending(null);
    },
    clear: () => clearStoredDraft(key),
  };
}
