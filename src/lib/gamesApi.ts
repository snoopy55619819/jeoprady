import { parseGameRow, serializeRounds } from "../game/normalize";
import type { Game, GameDraft, GameRow } from "../game/types";
import { supabase } from "./supabase";

function client() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env");
  }
  return supabase;
}

const COLUMNS = "id, name, created_at, rounds";

export async function listGames(): Promise<Game[]> {
  const { data, error } = await client().from("games").select(COLUMNS).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as GameRow[]).map(parseGameRow);
}

export async function saveGame(draft: GameDraft): Promise<Game> {
  const row = { name: draft.name.trim(), rounds: serializeRounds(draft) };
  const query = draft.id ? client().from("games").update(row).eq("id", draft.id) : client().from("games").insert(row);
  const { data, error } = await query.select(COLUMNS).single();
  if (error?.code === "PGRST116") {
    throw new Error(
      "Supabase didn't save the game. The games table may be missing an insert or update policy (see database_setup.sql).",
    );
  }
  if (error) throw new Error(error.message);
  return parseGameRow(data as GameRow);
}
