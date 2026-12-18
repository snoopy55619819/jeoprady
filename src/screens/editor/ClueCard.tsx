import { formatMoney } from "../../game/rules";
import type { Clue, MediaKind } from "../../game/types";
import { Icon, type IconName } from "../../ui/Icon";
import { clueStatus } from "./draft";

const MEDIA_ICONS: Record<MediaKind, IconName> = {
  image: "image",
  video: "play",
  youtube: "play",
  audio: "sound",
};

function previewText(clue: Clue): string {
  if (clue.prompt.trim()) return clue.prompt;
  if (clue.media) return `(${clue.media.kind} clue)`;
  return "Empty";
}

export function ClueCard({ clue, category, onOpen }: { clue: Clue; category: string; onOpen: () => void }) {
  const status = clueStatus(clue);
  const missing = clue.answer.trim() ? "Needs a clue" : "Needs an answer";

  return (
    <button
      type="button"
      onClick={onOpen}
      title={clue.prompt || undefined}
      aria-label={`${category || "Untitled category"} for ${formatMoney(clue.value)}: ${status === "done" ? "complete" : status === "empty" ? "empty" : missing.toLowerCase()}`}
      className={`tile flex h-28 w-full flex-col gap-1 rounded-xl p-2.5 text-left transition hover:-translate-y-0.5 ${
        status === "partial" ? "ring-2 ring-accent/70" : ""
      } ${status === "empty" ? "opacity-55 hover:opacity-100" : ""} ${clue.double ? "outline-2 outline-offset-2 outline-festive" : ""}`}
    >
      <span className="flex items-center justify-between gap-1">
        <span className="tile-ink font-display text-xl leading-none">{formatMoney(clue.value)}</span>
        <span className="flex items-center gap-1">
          {clue.media && <Icon name={MEDIA_ICONS[clue.media.kind]} className="size-4 text-ink/80" />}
          {clue.double && <Icon name="star" className="size-4 text-festive" />}
          {status === "done" && <Icon name="check" className="size-4 text-good" />}
        </span>
      </span>
      <span className={`line-clamp-2 text-xs leading-snug ${clue.prompt.trim() ? "text-ink" : "text-muted italic"}`}>
        {previewText(clue)}
      </span>
      {status === "partial" && <span className="mt-auto text-[11px] font-semibold text-accent">{missing}</span>}
      {status === "done" && <span className="mt-auto truncate text-[11px] text-muted">{clue.answer}</span>}
    </button>
  );
}
