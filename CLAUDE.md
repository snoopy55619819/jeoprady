# jeoprady

Jeopardy-style party game for friends, hosted on one screen (usually a TV). React 19 + TypeScript +
Vite + Tailwind v4 + Zustand, games stored in Supabase.

## Run

- `npm install`, then `npm run dev`. Needs `.env` with `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (the Supabase publishable key works). `.env` is git-ignored.
- `npm test` (vitest, game logic), `npm run lint`, `npm run build` (runs `tsc -b`).
- Deployed on Netlify (https://custom-jeopardy.netlify.app/) with no `netlify.toml`; functions use
  the default `netlify/functions` folder.
- Package manager is npm (`package-lock.json`); the project moved off Bun.

## Layout

- `src/game/`: pure model and rules (`types`, `normalize` for the DB JSON format, `rules`), the
  persisted game session store (`store.ts`, localStorage `jeopardy-session`) and user prefs
  (`prefs.ts`, `jeopardy-prefs`). Tests live in `game.test.ts`.
- `src/screens/`: Home, Setup, Board, Final (+ `final/` stages), Results, Editor (+ `editor/`).
- `src/components/`: ClueDialog, Scoreboard, Header, MediaView, Confetti, etc.
- `src/theme/`: winter effects (snow, lights, hat, snow caps). Theme colors are CSS variables in
  `src/index.css` under `[data-theme=...]` on `<html>`.
- `src/ui/`: small shared primitives (Button, Dialog, Field, Icon, ConfirmDialog).
- `netlify/functions/supabase-keep-alive.mts`: daily Netlify scheduled function that queries Supabase
  so the free project is not paused for inactivity. Type-checked by `tsconfig.netlify.json`.

## Data

`games(id, name, created_at, rounds jsonb)`. `rounds` is `[round1, round2, final]`; questions are
`{question, answer, value, attachment?, attachment_type?, double?}`. Older games use other point
values, so values always come from the data. `normalize.ts` parses and serializes this format; keep
it backward compatible. RLS allows public read/insert/update (see `database_setup.sql`).

## Conventions

- No code comments. Strict TS, no `any`.
- Game state changes go through store actions so they persist and can be undone (`history`).
- Must fit a 1280x720 screen without scrolling during play; check both themes.
- Clue images on ImgBB can be very slow on first load; the app preloads them at setup.
