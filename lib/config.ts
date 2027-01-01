/**
 * WatchList — central config (Melhores Práticas: versão num lugar só)
 *
 * A cada mudança: subir APP_VERSION (MAIOR.MENOR.CORREÇÃO) e APP_RELEASE_DATE
 * (data real da entrega). O footer lê daqui automaticamente.
 */
import type {
  MovieCollection,
  MovieDetails,
  TvDetails,
  TvSummary,
} from "./tmdb-types";
import { fmtDate } from "./format";

export const APP_NAME = "WatchList";
export const APP_VERSION = "1.37.0";
export const APP_RELEASE_DATE = "2027-01-01";

/** Must match the topbar/background color in globals.css (--bg-deep). */
export const THEME_COLOR = "#0c111b";

/* ---------------- Business rules ----------------
 * - Multi-user: each account only sees its own data (enforced by Supabase RLS).
 * - Library statuses: watchlist | watching | completed | dropped.
 * - Movies: "watched" = status completed (no per-episode tracking).
 * - TV: progress = watched episodes / total episodes (specials/season 0 excluded
 *   from progress math but still listed and trackable).
 * - No ratings in v1 (decided 2026-07-04; may come later).
 */
export const LIBRARY_STATUSES = [
  "watchlist",
  "watching",
  "completed",
  "dropped",
] as const;
export type LibraryStatus = (typeof LIBRARY_STATUSES)[number];

export const STATUS_LABELS: Record<LibraryStatus, string> = {
  watchlist: "Want to Watch",
  watching: "Watching",
  completed: "Completed",
  dropped: "Stopped",
};

/**
 * Must Watch is a highlight on top of the status, not a status. It stops
 * counting once you've finished (or stopped) the title.
 */
export function isMustWatch(
  item: { must_watch?: boolean; status: LibraryStatus } | undefined
): boolean {
  return Boolean(
    item?.must_watch && item.status !== "completed" && item.status !== "dropped"
  );
}

/** Progress bar colors on My List TV cards, based on the show's air status. */
export const SHOW_PROGRESS_COLORS = {
  /** Watching/Completed, and the show has ended — no more new episodes. */
  ended: "#9900FF",
  /** Watching/Completed, and the show is still airing/renewed. */
  continuing: "#66CC00",
  /** Stopped. Netflix red. */
  dropped: "#E50914",
} as const;

/** TMDB `TvDetails.status` values that mean the show won't get new episodes. */
export const ENDED_TV_STATUSES = ["Ended", "Canceled"];

/**
 * Text color for a show's air status, matching its progress bar. The purple
 * is lighter than the bar's so small text stays readable on dark cards.
 * Canceled gets its own soft red, though its bar is purple like Ended.
 */
export function airStatusColor(tvStatus: string): string {
  if (tvStatus === "Canceled") return "#F87171";
  return ENDED_TV_STATUSES.includes(tvStatus)
    ? "#BB5CFF"
    : SHOW_PROGRESS_COLORS.continuing;
}

/** Regular (non-specials) episode total for a show. */
export function regularEpisodeTotal(show: TvSummary): number {
  return show.seasons
    .filter((s) => s.season_number > 0)
    .reduce((sum, s) => sum + s.episode_count, 0);
}

/**
 * Regular episodes actually released so far, based on `last_episode_to_air`.
 * Unlike `regularEpisodeTotal`, this doesn't overcount an in-progress season
 * whose full episode count TMDB already lists before every episode has aired.
 */
export function releasedEpisodeCount(show: TvSummary): number {
  const last = show.last_episode_to_air;
  if (!last || last.season_number <= 0) return 0;
  const priorSeasons = show.seasons
    .filter((s) => s.season_number > 0 && s.season_number < last.season_number)
    .reduce((sum, s) => sum + s.episode_count, 0);
  return priorSeasons + last.episode_number;
}

/** How many episodes of one regular season have aired so far. */
export function releasedInSeason(
  show: TvSummary,
  season: Pick<TvSummary["seasons"][number], "season_number" | "episode_count">
): number {
  const { season_number, episode_count } = season;
  const last = show.last_episode_to_air;
  const next = show.next_episode_to_air;
  if (last && last.season_number > 0) {
    if (season_number < last.season_number) return episode_count;
    if (season_number > last.season_number) return 0;
    return Math.min(last.episode_number, episode_count);
  }
  // The last thing aired was a special, or TMDB doesn't say: go by what's next.
  if (next && next.season_number > 0) {
    if (season_number < next.season_number) return episode_count;
    if (season_number > next.season_number) return 0;
    return Math.min(next.episode_number - 1, episode_count);
  }
  return last || ENDED_TV_STATUSES.includes(show.status) ? episode_count : 0;
}

/**
 * Derives a TV show's library status from real progress: caught up on every
 * regular episode released so far → "completed", nothing watched → back to
 * "watchlist", anything in between → "watching". This is intentionally
 * re-evaluated against live TMDB data every time it's called (never just
 * trusted from a stored flag) — a show that was fully caught up yesterday
 * may have a new episode out today, which should flip it back to "watching"
 * the next time anything checks.
 */
export function deriveTvLibraryStatus(
  seenCount: number,
  show: TvSummary
): "watchlist" | "watching" | "completed" {
  if (seenCount <= 0) return "watchlist";
  const released = releasedEpisodeCount(show);
  return released > 0 && seenCount >= released ? "completed" : "watching";
}

/**
 * Status to show on screen. A saved "completed" goes stale when a new episode
 * airs, so it reads as "watching" while there are released episodes you
 * haven't seen. Display only, never saved. Pass undefined for whatever hasn't
 * loaded yet, and the saved status is kept.
 */
export function displayTvStatus(
  saved: LibraryStatus,
  seenCount: number | undefined,
  show: TvSummary | undefined
): LibraryStatus {
  if (saved !== "completed" || !seenCount || !show) return saved;
  return seenCount < releasedEpisodeCount(show) ? "watching" : saved;
}

/** Progress bar color for a show, based on your library status + its air status. */
export function showProgressColor(
  libraryStatus: LibraryStatus | undefined,
  tvStatus: string | undefined
): string | undefined {
  if (libraryStatus === "dropped") return SHOW_PROGRESS_COLORS.dropped;
  if (libraryStatus === "watching" || libraryStatus === "completed") {
    const ended = tvStatus ? ENDED_TV_STATUSES.includes(tvStatus) : false;
    return ended ? SHOW_PROGRESS_COLORS.ended : SHOW_PROGRESS_COLORS.continuing;
  }
  return undefined;
}

/**
 * Region used for "where to watch" / "in theaters" lookups (TMDB's
 * watch-provider and release-dates data is region-specific).
 */
export const AVAILABILITY_REGION = "US";

/** How many movies one /api/tmdb/collection-parts request may ask about. */
export const COLLECTION_PARTS_BATCH = 20;

/** Movie's number in its collection; null when it's the only one there. */
export function collectionPart(
  collection: MovieCollection | null | undefined,
  movieId: number
): number | null {
  if (!collection || collection.parts.length < 2) return null;
  const index = collection.parts.findIndex((p) => p.id === movieId);
  return index === -1 ? null : index + 1;
}

/** Search > New TV Shows / New Movies: how far back "new" goes. */
export const RECENT_DAYS = 10;

/** ~how long after a theatrical release we still call it "Theaters". */
const THEATERS_WINDOW_MS = 60 * 24 * 60 * 60 * 1000;

/**
 * TMDB lists every tier/reseller of a service as its own provider (e.g.
 * "Netflix" AND "Netflix Standard with Ads", "HBO Max" AND "HBO Max Amazon
 * Channel") — strips those suffixes down to the plain brand name so the
 * same service doesn't show up twice under different labels.
 */
function cleanProviderName(name: string): string {
  return name
    .replace(/\s+(Amazon|Roku(?:\s+Premium)?|Apple\s?TV)\s+Channel$/i, "")
    .replace(/\s+(?:(?:Basic|Standard)\s+)?with Ads$/i, "")
    .replace(/\s+(Premium|Essential|Standard|Basic)$/i, "")
    .replace(/\s+Plus$/i, "+")
    .trim();
}

/** De-dupes cleaned provider names case-insensitively, keeping first-seen casing. */
export function uniqueProviderNames(providers: { provider_name: string }[]): string[] {
  const seen = new Map<string, string>();
  for (const p of providers) {
    const cleaned = cleanProviderName(p.provider_name);
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) seen.set(key, cleaned);
  }
  return Array.from(seen.values());
}

/**
 * Free-to-watch providers (ad-supported, e.g. Tubi, Pluto TV) in our region —
 * distinct from `flatrate`, which still needs a paid subscription.
 */
export function freeWatchProviders(movie: MovieDetails): string[] {
  const providers = movie.watch_providers?.results?.[AVAILABILITY_REGION];
  const freeProviders = [...(providers?.free ?? []), ...(providers?.ads ?? [])];
  return uniqueProviderNames(freeProviders);
}

/**
 * Services you can say you have (Profile). `providerIds` are TMDB's US ids,
 * one per plan/reseller of the same service. Matched by id, not by name:
 * "Apple TV Amazon Channel" is not Prime Video.
 */
export const STREAMING_SERVICES = [
  { id: "netflix", label: "Netflix", providerIds: [8, 175, 1796] },
  { id: "hbo", label: "HBO Max", providerIds: [1899, 1825] },
  { id: "prime", label: "Prime Video", providerIds: [9, 613, 2100] },
  { id: "disney", label: "Disney+", providerIds: [337] },
  { id: "youtube", label: "YouTube", providerIds: [188, 192, 235] },
  { id: "hulu", label: "Hulu", providerIds: [15] },
  { id: "apple", label: "Apple TV", providerIds: [350, 2243] },
  { id: "paramount", label: "Paramount+", providerIds: [582, 633, 2303, 2616] },
  { id: "peacock", label: "Peacock", providerIds: [386, 387, 2553] },
  { id: "starz", label: "Starz", providerIds: [43, 634, 1794, 1855] },
  { id: "mgm", label: "MGM+", providerIds: [34, 583, 636] },
  { id: "amc", label: "AMC+", providerIds: [526, 528, 635, 1854] },
  { id: "discovery", label: "Discovery+", providerIds: [520, 584] },
  { id: "crunchyroll", label: "Crunchyroll", providerIds: [283, 1968] },
  { id: "mubi", label: "MUBI", providerIds: [11, 201] },
  { id: "criterion", label: "Criterion Channel", providerIds: [258] },
  { id: "shudder", label: "Shudder", providerIds: [99, 204, 2049] },
] as const;
export type StreamingServiceId = (typeof STREAMING_SERVICES)[number]["id"];

/** Until you choose, assume these. */
export const DEFAULT_STREAMING_SERVICES: StreamingServiceId[] = [
  "netflix",
  "hbo",
  "prime",
  "disney",
  "youtube",
];

/**
 * Your services that have this movie or show at no extra cost: subscription, free or
 * with ads. Rent/buy never counts.
 */
export function myStreamingLabels(
  title: Pick<MovieDetails, "watch_providers">,
  mine: readonly StreamingServiceId[]
): string[] {
  const providers = title.watch_providers?.results?.[AVAILABILITY_REGION];
  const ids = new Set(
    [
      ...(providers?.flatrate ?? []),
      ...(providers?.free ?? []),
      ...(providers?.ads ?? []),
    ].map((p) => p.provider_id)
  );
  return STREAMING_SERVICES.filter(
    (s) => mine.includes(s.id) && s.providerIds.some((id) => ids.has(id))
  ).map((s) => s.label);
}

/**
 * Up to 2 services where a show streams: subscription first, else free or
 * with ads. Rent/buy doesn't count. Empty when TMDB lists nothing.
 */
export function tvStreamingNames(
  show: Pick<TvDetails, "watch_providers">
): string[] {
  const providers = show.watch_providers?.results?.[AVAILABILITY_REGION];
  const entries = providers?.flatrate?.length
    ? providers.flatrate
    : [...(providers?.free ?? []), ...(providers?.ads ?? [])];
  return uniqueProviderNames(entries).slice(0, 2);
}

export type MovieAvailability =
  | { kind: "upcoming"; label: string }
  | { kind: "theaters"; label: string }
  | { kind: "streaming"; label: string }
  | { kind: "released"; label: string }
  | { kind: "unknown" };

/**
 * Best-effort "where does this movie stand right now" — upcoming release,
 * still in theaters, streaming somewhere, or just released with no further
 * signal. TMDB's coverage of watch-provider/release-type data isn't
 * complete for every title, so this always falls back to the plain release
 * date rather than guessing.
 */
export function movieAvailability(movie: MovieDetails): MovieAvailability {
  const releaseDate = movie.release_date || null;
  if (!releaseDate) return { kind: "unknown" };

  const now = Date.now();
  const releaseTime = new Date(`${releaseDate}T12:00:00`).getTime();
  if (!Number.isNaN(releaseTime) && releaseTime > now) {
    return { kind: "upcoming", label: `Releases ${fmtDate(releaseDate)}` };
  }

  const providers = movie.watch_providers?.results?.[AVAILABILITY_REGION];
  const streamProviders = providers?.flatrate ?? providers?.rent ?? providers?.buy;
  if (streamProviders && streamProviders.length > 0) {
    const names = uniqueProviderNames(streamProviders).slice(0, 2);
    return { kind: "streaming", label: names.join(", ") };
  }

  const regionReleases = movie.release_dates?.results?.find(
    (r) => r.iso_3166_1 === AVAILABILITY_REGION
  )?.release_dates;
  // type 2 = limited theatrical, 3 = theatrical, 4 = digital, 6 = TV.
  const theatrical = regionReleases
    ?.filter((r) => r.type === 2 || r.type === 3)
    .sort((a, b) => b.release_date.localeCompare(a.release_date))[0];
  const hasDigitalOrTv = regionReleases?.some((r) => r.type === 4 || r.type === 6);
  if (theatrical && !hasDigitalOrTv) {
    const theatricalTime = new Date(theatrical.release_date).getTime();
    if (!Number.isNaN(theatricalTime) && now - theatricalTime <= THEATERS_WINDOW_MS) {
      return { kind: "theaters", label: "Theaters" };
    }
  }

  return { kind: "released", label: `Released ${fmtDate(releaseDate)}` };
}

/* ---------------- TMDB image helpers ---------------- */
const TMDB_IMG_BASE = "https://image.tmdb.org/t/p";

export function tmdbPoster(path: string | null, size: "w185" | "w342" | "w500" = "w342") {
  return path ? `${TMDB_IMG_BASE}/${size}${path}` : null;
}

export function tmdbBackdrop(path: string | null, size: "w780" | "w1280" = "w780") {
  return path ? `${TMDB_IMG_BASE}/${size}${path}` : null;
}

/** Full-resolution original (no resize) — used by the tap-to-zoom lightbox. */
export function tmdbOriginal(path: string | null) {
  return path ? `${TMDB_IMG_BASE}/original${path}` : null;
}

export function tmdbProfile(path: string | null) {
  return path ? `${TMDB_IMG_BASE}/w185${path}` : null;
}
