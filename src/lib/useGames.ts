import { useCallback, useEffect, useState } from "react";
import type { Game } from "../game/types";
import { listGames } from "./gamesApi";

type GamesState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; games: Game[] };

export function useGames() {
  const [state, setState] = useState<GamesState>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listGames().then(
      (games) => !cancelled && setState({ status: "ready", games }),
      (error: unknown) =>
        !cancelled && setState({ status: "error", message: error instanceof Error ? error.message : String(error) }),
    );
    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setVersion((v) => v + 1);
  }, []);

  return { state, reload };
}
