import { useEffect, useState, type ReactNode } from "react";
import { usePrefs } from "../game/prefs";
import { WinterHat } from "../theme/ThemeEffects";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { SettingsDialog } from "./SettingsDialog";

function useFullscreen() {
  const [on, setOn] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const sync = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () =>
    void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
      () => undefined,
    );
  return { on, toggle, supported: document.fullscreenEnabled };
}

export function Header({ onHome, children }: { onHome?: () => void; children?: ReactNode }) {
  const theme = usePrefs((s) => s.theme);
  const setTheme = usePrefs((s) => s.setTheme);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fullscreen = useFullscreen();

  return (
    <header
      className={`relative z-20 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-2 sm:px-6 ${theme === "winter" ? "pt-10" : "pt-4"}`}
    >
      <button
        type="button"
        onClick={onHome}
        disabled={!onHome}
        className="relative font-display text-4xl leading-none tracking-wide text-accent uppercase drop-shadow-[0_3px_0_rgba(0,0,0,0.45)] disabled:cursor-default sm:text-5xl"
      >
        Jeopardy!
        {theme === "winter" && (
          <WinterHat className="pointer-events-none absolute -top-5 -left-4 w-10 -rotate-[18deg] sm:w-12" />
        )}
      </button>
      <div className="flex min-w-0 flex-1 items-center justify-center">{children}</div>
      <nav className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          aria-label={theme === "winter" ? "Switch to classic theme" : "Switch to winter theme"}
          title={theme === "winter" ? "Classic theme" : "Winter theme"}
          onClick={() => setTheme(theme === "winter" ? "classic" : "winter")}
        >
          <Icon name={theme === "winter" ? "star" : "snow"} />
        </Button>
        {fullscreen.supported && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={fullscreen.on ? "Exit full screen" : "Full screen"}
            title="Full screen"
            onClick={fullscreen.toggle}
          >
            <Icon name="expand" />
          </Button>
        )}
        <Button variant="ghost" size="sm" aria-label="Settings" title="Settings" onClick={() => setSettingsOpen(true)}>
          <Icon name="settings" />
        </Button>
        {onHome && (
          <Button variant="ghost" size="sm" aria-label="Home" title="Home" onClick={onHome}>
            <Icon name="home" />
          </Button>
        )}
      </nav>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
