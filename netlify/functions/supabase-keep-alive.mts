import type { Config } from "@netlify/functions";

export default async () => {
  const url = Netlify.env.get("VITE_SUPABASE_URL");
  const key = Netlify.env.get("VITE_SUPABASE_ANON_KEY");
  if (!url || !key) throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be available to functions");

  const res = await fetch(`${url}/rest/v1/games?select=id&limit=1`, { headers: { apikey: key } });
  if (!res.ok) throw new Error(`Supabase keep-alive failed: ${res.status} ${await res.text()}`);
  console.log(`Supabase keep-alive ok (${res.status})`);
};

export const config: Config = {
  schedule: "@daily",
};
