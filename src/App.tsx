import { useEffect, useState } from "react";
import { ClueDialog } from "./components/ClueDialog";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { Scoreboard } from "./components/Scoreboard";
import { usePrefs } from "./game/prefs";
import { useGame } from "./game/store";
import type { Game, Phase } from "./game/types";
import { Board, RoundTabs } from "./screens/Board";
import { Editor } from "./screens/Editor";
import { Final } from "./screens/Final";
import { Home } from "./screens/Home";
import { Results } from "./screens/Results";
import { Setup } from "./screens/Setup";
import { ThemeEffects } from "./theme/ThemeEffects";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { useAnimatedFavicon } from "./lib/useAnimatedFavicon";

type View = { name: "home" } | { name: "editor"; game?: Game };

function Play({ phase }: { phase: Phase }) {
  const exit = useGame((s) => s.exit);
  const [leaving, setLeaving] = useState(false);
  const leave = () => setLeaving(true);
  const confirmLeave = (
    <ConfirmDialog
      open={leaving}
      title="Leave this game?"
      confirmLabel="Leave game"
      cancelLabel="Keep playing"
      onConfirm={exit}
      onCancel={() => setLeaving(false)}
    >
      Scores and progress for this game will be cleared.
    </ConfirmDialog>
  );

  if (phase === "setup") {
    return (
      <>
        <Header onHome={exit} />
        <main className="relative z-10 flex-1 overflow-y-auto">
          <Setup />
        </main>
      </>
    );
  }

  if (phase === "results") {
    return (
      <>
        <Header onHome={leave} />
        <main className="relative z-10 flex-1 overflow-y-auto">
          <Results />
        </main>
        {confirmLeave}
      </>
    );
  }

  return (
    <>
      <Header onHome={leave}>
        <RoundTabs />
      </Header>
      <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto pt-2">
        {phase === "board" ? <Board /> : <Final />}
      </main>
      {phase === "board" && <Scoreboard />}
      <ClueDialog />
      {confirmLeave}
    </>
  );
}

export default function App() {
  const theme = usePrefs((s) => s.theme);
  const phase = useGame((s) => s.session?.phase);
  const start = useGame((s) => s.start);
  const exit = useGame((s) => s.exit);
  const lastPlayerNames = usePrefs((s) => s.lastPlayerNames);
  const [view, setView] = useState<View>({ name: "home" });
  const [justSaved, setJustSaved] = useState<Game | null>(null);

  useAnimatedFavicon();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="relative flex h-full flex-col">
      <ThemeEffects />
      {phase ? (
        <ErrorBoundary onReset={exit}>
          <Play phase={phase} />
        </ErrorBoundary>
      ) : view.name === "editor" ? (
        <Editor
          initial={view.game}
          onDone={(saved) => {
            setView({ name: "home" });
            setJustSaved(saved ?? null);
          }}
        />
      ) : (
        <>
          <Header />
          <main className="relative z-10 flex-1 overflow-y-auto">
            <Home
              onPlay={(game) => start(game, lastPlayerNames)}
              onEdit={(game) => setView({ name: "editor", game })}
            />
          </main>
          <ConfirmDialog
            open={justSaved !== null}
            title="Game saved"
            confirmLabel="Play it now"
            cancelLabel="Not yet"
            onConfirm={() => {
              if (justSaved) start(justSaved, lastPlayerNames);
              setJustSaved(null);
            }}
            onCancel={() => setJustSaved(null)}
          >
            "{justSaved?.name}" is ready for game night.
          </ConfirmDialog>
        </>
      )}
    </div>
  );
}
