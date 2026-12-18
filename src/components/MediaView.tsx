import { useState } from "react";
import { youtubeId } from "../game/normalize";
import type { Media } from "../game/types";
import { Icon } from "../ui/Icon";

const frame = "max-w-full rounded-xl border border-line shadow-2xl";

function Failed({ media }: { media: Media }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line p-6 text-center text-muted">
      <Icon name="image" className="size-8" />
      <p className="text-sm font-semibold">This {media.kind} didn't load</p>
      <a href={media.url} target="_blank" rel="noreferrer" className="max-w-md truncate text-xs underline">
        {media.url}
      </a>
    </div>
  );
}

function ImageView({ url, className }: { url: string; className: string }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  if (state === "failed") return <Failed media={{ kind: "image", url }} />;
  return (
    <div className="relative flex h-full max-h-full items-center justify-center">
      {state === "loading" && (
        <div className="flex size-48 flex-col items-center justify-center gap-3 rounded-xl border border-line bg-black/20 text-muted">
          <span className="size-8 animate-spin rounded-full border-4 border-line border-t-accent" />
          <span className="text-xs font-semibold tracking-widest uppercase">Loading image</span>
        </div>
      )}
      <img
        src={url}
        alt="Clue"
        className={`${frame} object-contain ${state === "loading" ? "absolute size-0 opacity-0" : "animate-pop-in"} ${className}`}
        onLoad={() => setState("ready")}
        onError={() => setState("failed")}
      />
    </div>
  );
}

export function MediaView({ media, className = "max-h-[45vh]" }: { media: Media; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Failed media={media} />;
  const fail = () => setFailed(true);

  switch (media.kind) {
    case "youtube":
      return (
        <iframe
          className={`aspect-video w-[min(100%,calc(45vh*16/9))] rounded-xl border border-line ${className}`}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId(media.url)}?rel=0`}
          title="Clue video"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      );
    case "video":
      return <video src={media.url} controls className={`${frame} ${className}`} onError={fail} />;
    case "audio":
      return <audio src={media.url} controls className="w-full max-w-lg" onError={fail} />;
    default:
      return <ImageView url={media.url} className={className} />;
  }
}
