import { useEffect, useState } from "react";
import { MediaView } from "../../components/MediaView";
import { detectMediaKind, MEDIA_KINDS } from "../../game/normalize";
import type { Media, MediaKind } from "../../game/types";
import { Select, TextInput } from "../../ui/Field";
import { Icon } from "../../ui/Icon";
import { FieldLabel } from "./FieldLabel";

function useSettled<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function nextMedia(current: Media | undefined, url: string): Media | undefined {
  if (!url.trim()) return undefined;
  const detected = detectMediaKind(url);
  const overridden = current !== undefined && current.kind !== detectMediaKind(current.url);
  const kind = overridden && detected !== "youtube" && current.kind !== "youtube" ? current.kind : detected;
  return { url, kind };
}

export function MediaField({
  media,
  onChange,
}: {
  media: Media | undefined;
  onChange: (media: Media | undefined) => void;
}) {
  const url = media?.url ?? "";
  const settledUrl = useSettled(url, 400);
  const detected = media ? detectMediaKind(media.url) : null;

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel
        label="Media link"
        aside={
          media && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="inline-flex items-center gap-1 normal-case tracking-normal text-muted hover:text-ink"
            >
              <Icon name="x" className="size-3.5" />
              Remove
            </button>
          )
        }
      >
        {(id) => (
          <TextInput
            id={id}
            type="url"
            inputMode="url"
            value={url}
            placeholder="https://… image, video, audio or YouTube"
            onChange={(e) => onChange(nextMedia(media, e.target.value))}
          />
        )}
      </FieldLabel>
      {media && detected && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>
            Detected <span className="font-semibold text-ink">{detected}</span>
          </span>
          <label className="ml-auto flex items-center gap-2">
            Show as
            <Select
              value={media.kind}
              disabled={detected === "youtube"}
              onChange={(e) => onChange({ ...media, kind: e.target.value as MediaKind })}
            >
              {MEDIA_KINDS.map((kind) => (
                <option key={kind} value={kind} disabled={kind === "youtube" && detected !== "youtube"}>
                  {kind}
                </option>
              ))}
            </Select>
          </label>
        </div>
      )}
      <div className="flex h-56 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-black/20 p-2">
        {media && settledUrl === media.url ? (
          <MediaView key={`${media.kind}:${media.url}`} media={media} className="max-h-full" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-center text-sm text-muted">
            <Icon name="image" className="size-8 opacity-60" />
            {media ? "Loading preview…" : "Optional: a picture, clip or song for this clue"}
          </div>
        )}
      </div>
    </div>
  );
}
