// Adds a hand-made list of movies to library_items as "completed" with the
// real watched date. Reads data/watched-list.json (gitignored):
//   { "movies": [{ "tmdbId": 123, "watchedOn": "YYYY-MM-DD" }] }
// Movies already completed are left alone. Ones in the library with another
// status are replaced (delete + insert), because the updated_at trigger would
// overwrite the watched date with now() on a plain update/upsert.
// Dry-run by default — pass --commit to actually write.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./lib/env.mjs";
import { ask, askHidden } from "./lib/prompt.mjs";

const commit = process.argv.includes("--commit");

loadEnvLocal(path.join(import.meta.dirname, "..", "..", ".env.local"));
const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, TMDB_API_KEY } = process.env;

async function tmdbMovieDetails(id) {
  const url = new URL(`https://api.themoviedb.org/3/movie/${id}`);
  url.searchParams.set("language", "en-US");
  const headers = { accept: "application/json" };
  if (TMDB_API_KEY.startsWith("eyJ")) headers.Authorization = `Bearer ${TMDB_API_KEY}`;
  else url.searchParams.set("api_key", TMDB_API_KEY);
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB ${res.status} for movie/${id}`);
  return res.json();
}

async function main() {
  const listPath = path.join(import.meta.dirname, "data", "watched-list.json");
  const { movies } = JSON.parse(fs.readFileSync(listPath, "utf8"));
  console.log(`${movies.length} movies. Mode: ${commit ? "COMMIT" : "DRY RUN (pass --commit to write)"}\n`);

  // Resolve everything first, so a TMDB failure stops before any write.
  const rows = [];
  for (const m of movies) {
    const details = await tmdbMovieDetails(m.tmdbId);
    // Noon UTC keeps the same calendar day in the Americas and Europe.
    const watchedAt = new Date(`${m.watchedOn}T12:00:00Z`).toISOString();
    rows.push({
      tmdb_id: m.tmdbId,
      media_type: "movie",
      status: "completed",
      title: details.title,
      poster_path: details.poster_path,
      release_date: details.release_date || null,
      created_at: watchedAt,
      updated_at: watchedAt,
    });
    console.log(`  ${m.watchedOn}  ${details.title} (tmdb ${m.tmdbId})`);
  }
  if (!commit) return;

  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const email = await ask("\nSupabase login email: ");
  const password = await askHidden("Password: ");
  const { data: auth, error: authError } = await supabase.auth.signInWithPassword({ email, password });
  if (authError || !auth.user) throw new Error(`Login failed: ${authError?.message}`);

  const table = () => supabase.from("library_items");
  const { data: existing, error: readError } = await table()
    .select("*")
    .eq("user_id", auth.user.id)
    .eq("media_type", "movie")
    .in("tmdb_id", rows.map((r) => r.tmdb_id));
  if (readError) throw readError;
  const existingById = new Map(existing.map((r) => [r.tmdb_id, r]));

  let written = 0;
  let skipped = 0;
  let failed = 0;
  console.log("");
  for (const row of rows) {
    const old = existingById.get(row.tmdb_id);
    if (old?.status === "completed") {
      console.log(`  = ${row.title}: already watched on ${old.updated_at.slice(0, 10)}, left as is`);
      skipped++;
      continue;
    }
    if (old) {
      const { error } = await table().delete().eq("id", old.id);
      if (error) {
        console.error(`  ! ${row.title}: ${error.message}`);
        failed++;
        continue;
      }
    }
    const { error } = await table().insert({ ...row, user_id: auth.user.id });
    if (error) {
      console.error(`  ! ${row.title}: ${error.message}`);
      failed++;
      if (old) {
        const { error: restoreError } = await table().insert(old);
        if (restoreError) console.error(`  ! could not restore previous entry: ${JSON.stringify(old)}`);
      }
      continue;
    }
    console.log(`  + ${row.title}${old ? ` (was ${old.status})` : ""}`);
    written++;
  }
  console.log(`\nDone. Written: ${written}, already watched: ${skipped}, failed: ${failed}`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
