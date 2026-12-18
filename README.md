# Jeopardy

A Jeopardy-style party game for game nights with friends. One person hosts on a TV or laptop.

- 1 to 5 players, two board rounds and Final Jeopardy with wagers
- Text, image, video, audio and YouTube clues, plus double-points clues
- Friendly scoring by default, with an optional "wrong answers lose points" switch
- Undo, manual score fixes, keyboard shortcuts, and the game survives a page refresh
- Build and edit games in the app (or paste them in as JSON), saved to Supabase
- Winter and classic themes

## Setup

```bash
npm install
```

Create `.env` with your Supabase project's URL and publishable (anon) key:

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<key>
```

Run `database_setup.sql` once in the Supabase SQL editor to create the `games` table.

```bash
npm run dev
```

## Keeping Supabase awake

Supabase pauses free projects after about a week without database activity.
`netlify/functions/supabase-keep-alive.mts` is a Netlify scheduled function that reads one row from
`games` once a day so the project stays active. It uses the same `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` environment variables as the build, so in Netlify they must be available to
Functions as well as Builds (the default "All scopes" covers both). Its runs show under
Logs > Functions > supabase-keep-alive.

## Hosting shortcuts

During a clue: `Space` reveals the answer, `1`-`5` marks a player right, `Shift` + `1`-`5` marks them
wrong, `Esc` goes back to the board.
