import { NextRequest } from "next/server";
import { z } from "zod";
import { tmdbFetch, tmdbErrorResponse } from "@/lib/tmdb";
import { AVAILABILITY_REGION, RECENT_DAYS } from "@/lib/config";
import type {
  RecentReleasesResponse,
  RecentRelease,
  TmdbListItem,
  TvDetails,
} from "@/lib/tmdb-types";

const querySchema = z.object({ media: z.enum(["movie", "tv"]) });

const MAX_ITEMS = 30;
const CACHE_SECONDS = 3 * 60 * 60;
/** Popular airing shows whose seasons we check (3 pages of 20). */
const AIRING_PAGES = ["1", "2", "3"];
/** News, soaps and talk shows: they never stop airing, so nothing "comes out". */
const ENDLESS_TV_GENRES = "10763,10766,10767";

type Discover = { results: TmdbListItem[] };
interface Window {
  from: string;
  to: string;
}

/** Search > "New": what came out in the last RECENT_DAYS days, most popular first. */
export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    media: request.nextUrl.searchParams.get("media"),
  });
  if (!parsed.success) {
    return Response.json({ error: "Bad ?media=" }, { status: 400 });
  }

  const now = Date.now();
  // US calendar day: in UTC, "tomorrow" starts in the evening over there.
  const day = (ms: number) =>
    new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const window = { from: day(now - RECENT_DAYS * 86_400_000), to: day(now) };
  try {
    const items =
      parsed.data.media === "movie"
        ? await recentMovies(window)
        : await recentShows(window);
    return Response.json({
      items: items.slice(0, MAX_ITEMS),
    } satisfies RecentReleasesResponse);
  } catch (err) {
    return tmdbErrorResponse(err);
  }
}

/** Opened in US theaters. `release_date` (not `primary_release_date`) is what
 * ties the date to the theatrical release; otherwise TV movies slip in. */
async function recentMovies({ from, to }: Window): Promise<RecentRelease[]> {
  const pages = await Promise.all(
    ["1", "2"].map((page) =>
      tmdbFetch<Discover>(
        "/discover/movie",
        {
          sort_by: "popularity.desc",
          "release_date.gte": from,
          "release_date.lte": to,
          with_release_type: "2|3",
          region: AVAILABILITY_REGION,
          page,
        },
        CACHE_SECONDS
      )
    )
  );
  // Old movies back in theaters match too; their own date gives them away.
  return dedupe(pages.flatMap((p) => p.results)).flatMap((m) =>
    m.release_date && m.release_date >= from && m.release_date <= to
      ? [{ ...m, released_on: m.release_date }]
      : []
  );
}

/** On US streaming: brand-new series, plus new seasons of popular ones. */
async function recentShows({ from, to }: Window): Promise<RecentRelease[]> {
  const base = {
    sort_by: "popularity.desc",
    watch_region: AVAILABILITY_REGION,
    with_watch_monetization_types: "flatrate|free|ads",
    without_genres: ENDLESS_TV_GENRES,
  };
  const [premieres, ...airing] = await Promise.all([
    tmdbFetch<Discover>(
      "/discover/tv",
      { ...base, "first_air_date.gte": from, "first_air_date.lte": to },
      CACHE_SECONDS
    ),
    ...AIRING_PAGES.map((page) =>
      tmdbFetch<Discover>(
        "/discover/tv",
        { ...base, "air_date.gte": from, "air_date.lte": to, page },
        CACHE_SECONDS
      )
    ),
  ]);

  const newSeries: RecentRelease[] = premieres.results.map((s) => ({
    ...s,
    released_on: s.first_air_date ?? to,
    season_number: 1,
  }));

  // TMDB can't filter by season premiere, so look at each show's seasons.
  const newIds = new Set(newSeries.map((s) => s.id));
  const returning = dedupe(airing.flatMap((p) => p.results)).filter(
    (s) => !newIds.has(s.id)
  );
  const newSeasons = await Promise.all(
    returning.map(async (s): Promise<RecentRelease | null> => {
      try {
        const show = await tmdbFetch<TvDetails>(`/tv/${s.id}`, {}, CACHE_SECONDS);
        const season = show.seasons.find(
          (x) =>
            x.season_number > 0 &&
            x.air_date !== null &&
            x.air_date >= from &&
            x.air_date <= to
        );
        return season
          ? { ...s, released_on: season.air_date!, season_number: season.season_number }
          : null;
      } catch {
        return null; // one show failing shouldn't hide the rest
      }
    })
  );

  return [
    ...newSeries,
    ...newSeasons.filter((s): s is RecentRelease => s !== null),
  ].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
}

function dedupe(items: TmdbListItem[]): TmdbListItem[] {
  return [...new Map(items.map((i) => [i.id, i])).values()];
}
