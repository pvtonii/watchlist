import {
  AVAILABILITY_REGION,
  DEFAULT_STREAMING_SERVICES,
  type StreamingServiceId,
} from "@/lib/config";
import { pushKeys, sendPush, type PushMessage, type PushRow } from "@/lib/push";
import {
  describeNews,
  providerKeys,
  type RegionProviders,
} from "@/lib/streaming-alerts";
import { createAdminClient } from "@/lib/supabase/admin";
import { tmdbFetch } from "@/lib/tmdb";

export const maxDuration = 60;

/** Matches the cron in vercel.json (17:00 UTC, noon in New York in winter). */
const CHECK_HOUR_UTC = 17;
const TMDB_BATCH = 10;
/** More news than this for one person becomes a single summary. */
const MAX_SEPARATE = 3;

interface MovieRow {
  user_id: string;
  tmdb_id: number;
  title: string;
}

/**
 * Daily: finds movies on people's lists (Want to Watch, which includes Must
 * Watch) that became available at home and notifies them.
 *
 * The URL is public, so it protects itself: it only works after
 * CHECK_HOUR_UTC and once per day, however many times it's called.
 */
export async function GET() {
  const now = new Date();
  if (now.getUTCHours() < CHECK_HOUR_UTC) {
    return Response.json({ ok: true, skipped: "too early" });
  }

  const db = createAdminClient();
  try {
    const keys = await pushKeys(); // also makes sure the config row exists
    const today = now.toISOString().slice(0, 10);
    const { data: claimed, error: claimError } = await db
      .from("push_config")
      .update({ last_check_on: today })
      .eq("id", 1)
      .or(`last_check_on.is.null,last_check_on.lt.${today}`)
      .select("id");
    if (claimError) throw claimError;
    if (claimed.length === 0) {
      return Response.json({ ok: true, skipped: "already ran today" });
    }

    const movies = await readAll<MovieRow>((from, to) =>
      db
        .from("library_items")
        .select("user_id, tmdb_id, title")
        .eq("media_type", "movie")
        .eq("status", "watchlist")
        .order("id")
        .range(from, to)
    );
    const states = await readAll<{ user_id: string; tmdb_id: number; seen: string[] }>(
      (from, to) =>
        db
          .from("movie_alert_state")
          .select("user_id, tmdb_id, seen")
          .order("user_id")
          .order("tmdb_id")
          .range(from, to)
    );
    const settings = await readAll<{
      user_id: string;
      streaming_services: StreamingServiceId[];
    }>((from, to) =>
      db
        .from("user_settings")
        .select("user_id, streaming_services")
        .order("user_id")
        .range(from, to)
    );
    const devices = await readAll<PushRow & { user_id: string }>((from, to) =>
      db
        .from("push_subscriptions")
        .select("user_id, endpoint, p256dh, auth")
        .order("endpoint")
        .range(from, to)
    );

    const providers = await fetchProviders([
      ...new Set(movies.map((m) => m.tmdb_id)),
    ]);
    const seenBy = new Map(states.map((s) => [`${s.user_id}:${s.tmdb_id}`, s.seen]));
    const servicesBy = new Map(settings.map((s) => [s.user_id, s.streaming_services]));

    let sentCount = 0;
    for (const userId of new Set(movies.map((m) => m.user_id))) {
      const mine = servicesBy.get(userId) ?? DEFAULT_STREAMING_SERVICES;
      const news: { movie: MovieRow; text: string }[] = [];
      const newsRows: StateRow[] = [];
      const quietRows: StateRow[] = [];

      for (const movie of movies) {
        if (movie.user_id !== userId) continue;
        const current = providers.get(movie.tmdb_id);
        if (!current) continue; // TMDB failed for this one: try tomorrow
        const seen = seenBy.get(`${userId}:${movie.tmdb_id}`);
        // First time we see a movie: just remember where it already is.
        const text = seen ? describeNews(current, seen, mine) : null;
        const all = [...new Set([...(seen ?? []), ...providerKeys(current)])];
        if (seen && all.length === seen.length) continue;
        const row = {
          user_id: userId,
          tmdb_id: movie.tmdb_id,
          seen: all,
          updated_at: now.toISOString(),
        };
        if (text) {
          news.push({ movie, text });
          newsRows.push(row);
        } else quietRows.push(row);
      }

      await saveState(db, quietRows);
      if (news.length === 0) continue;

      const mineDevices = devices.filter((d) => d.user_id === userId);
      let delivered = mineDevices.length === 0;
      for (const message of toMessages(news)) {
        const results = await Promise.all(
          mineDevices.map((device) => sendPush(device, message, keys))
        );
        if (results.some(Boolean)) {
          delivered = true;
          sentCount++;
        }
      }
      // Nothing got through: keep it as news, so tomorrow tries again.
      if (delivered) await saveState(db, newsRows);
    }

    return Response.json({ ok: true, checked: providers.size, sent: sentCount });
  } catch (err) {
    console.error("streaming check", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}

interface StateRow {
  user_id: string;
  tmdb_id: number;
  seen: string[];
  updated_at: string;
}

async function saveState(db: ReturnType<typeof createAdminClient>, rows: StateRow[]) {
  if (rows.length === 0) return;
  const { error } = await db
    .from("movie_alert_state")
    .upsert(rows, { onConflict: "user_id,tmdb_id" });
  if (error) throw error;
}

function toMessages(news: { movie: MovieRow; text: string }[]): PushMessage[] {
  if (news.length > MAX_SEPARATE) {
    const titles = news.slice(0, 3).map((n) => n.movie.title).join(", ");
    return [
      {
        title: `${news.length} movies on your list are ready to watch`,
        body: `${titles} and ${news.length - 3} more`,
        url: "/?tab=movie",
        tag: "streaming-summary",
      },
    ];
  }
  return news.map(({ movie, text }) => ({
    title: movie.title,
    body: text,
    url: `/movie/${movie.tmdb_id}`,
    tag: `movie-${movie.tmdb_id}`,
  }));
}

/** Supabase returns at most 1000 rows per request. */
async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>
): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw error;
    rows.push(...(data as T[]));
    if ((data as T[]).length < size) return rows;
  }
}

async function fetchProviders(ids: number[]) {
  const map = new Map<number, RegionProviders>();
  for (let i = 0; i < ids.length; i += TMDB_BATCH) {
    await Promise.all(
      ids.slice(i, i + TMDB_BATCH).map(async (id) => {
        try {
          const res = await tmdbFetch<{ results?: Record<string, RegionProviders> }>(
            `/movie/${id}/watch/providers`
          );
          map.set(id, res.results?.[AVAILABILITY_REGION] ?? {});
        } catch (err) {
          console.error("providers", id, err instanceof Error ? err.message.slice(0, 80) : "");
        }
      })
    );
  }
  return map;
}
