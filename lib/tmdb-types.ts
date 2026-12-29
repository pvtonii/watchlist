/** Shapes of the TMDB data our API routes return (subset of the full API). */

import { tvStreamingNames } from "./config";

export type MediaType = "movie" | "tv";

export interface TmdbListItem {
  id: number;
  media_type?: MediaType;
  title?: string; // movies
  name?: string; // tv
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  release_date?: string; // movies
  first_air_date?: string; // tv
  vote_average?: number;
  popularity?: number;
}

/** Actor page: a title they acted in. */
export interface PersonCredit
  extends Pick<
    TmdbListItem,
    | "id"
    | "title"
    | "name"
    | "poster_path"
    | "release_date"
    | "first_air_date"
    | "vote_average"
  > {
  media_type: MediaType;
  character: string;
  vote_count?: number;
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string | null;
  /** One entry per title, best known first. */
  credits: PersonCredit[];
}

/** A movie series, e.g. "John Wick Collection". */
export interface MovieCollection {
  id: number;
  name: string;
  /** In release order; undated ones last. */
  parts: {
    id: number;
    title: string;
    poster_path: string | null;
    release_date: string | null;
  }[];
}

/** Movie id → its number in the collection. Missing id = lookup failed. */
export interface CollectionPartsResponse {
  parts: Record<number, number | null>;
}

export interface TmdbSearchResponse {
  results: TmdbListItem[];
}

/** Home > Movies: upcoming theatrical/streaming releases from TMDB. */
export interface UpcomingMoviesResponse {
  movies: TmdbListItem[];
}

/** Search > New: something that came out in the last few days. */
export interface RecentRelease extends TmdbListItem {
  released_on: string;
  /** TV only: the season that premiered (1 = brand-new series). */
  season_number?: number;
}

export interface RecentReleasesResponse {
  items: RecentRelease[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface WatchProviderEntry {
  provider_id: number;
  provider_name: string;
}

export interface WatchProvidersResponse {
  results: Record<
    string,
    {
      link: string;
      flatrate?: WatchProviderEntry[];
      free?: WatchProviderEntry[];
      ads?: WatchProviderEntry[];
      rent?: WatchProviderEntry[];
      buy?: WatchProviderEntry[];
    }
  >;
}

export interface ReleaseDatesResponse {
  results: {
    iso_3166_1: string;
    release_dates: { type: number; release_date: string }[];
  }[];
}

export interface MovieDetails {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  runtime: number | null;
  genres: { id: number; name: string }[];
  credits?: { cast: CastMember[] };
  /** Re-keyed from TMDB's `"watch/providers"` field by our API route. */
  watch_providers?: WatchProvidersResponse;
  release_dates?: ReleaseDatesResponse;
  belongs_to_collection?: { id: number; name: string } | null;
  /** Filled in by our API route from `belongs_to_collection`. */
  collection?: MovieCollection | null;
}

export interface SeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  poster_path: string | null;
  air_date: string | null;
}

export interface EpisodeStub {
  season_number: number;
  episode_number: number;
  name: string;
  air_date: string | null;
}

export interface TvDetails {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  status: string; // "Returning Series" | "Ended" | ...
  number_of_seasons: number;
  number_of_episodes: number;
  genres: { id: number; name: string }[];
  networks: { id: number; name: string; logo_path: string | null }[];
  seasons: SeasonSummary[];
  next_episode_to_air: EpisodeStub | null;
  last_episode_to_air: EpisodeStub | null;
  /** Typical episode length(s) in minutes, per TMDB (often a single value). */
  episode_run_time: number[];
  credits?: { cast: CastMember[] };
  /** Re-keyed from `"watch/providers"` by our API route (our region only). */
  watch_providers?: WatchProvidersResponse;
}

/**
 * The part of TvDetails that lists and stats need (Home, My List, Profile).
 * Saved on the device so Home opens with content — keep it small.
 * A full TvDetails is also a valid TvSummary.
 */
export interface TvSummary
  extends Pick<
    TvDetails,
    "id" | "name" | "poster_path" | "first_air_date" | "status" | "episode_run_time"
  > {
  genres: { name: string }[];
  networks: { name: string }[];
  seasons: Pick<SeasonSummary, "season_number" | "episode_count">[];
  next_episode_to_air: EpisodeStub | null;
  last_episode_to_air: EpisodeStub | null;
  /** Where it streams. Optional: copies saved before v1.31.0 don't have it. */
  streaming?: string[];
}

function toEpisodeStub(ep: EpisodeStub | null): EpisodeStub | null {
  return (
    ep && {
      season_number: ep.season_number,
      episode_number: ep.episode_number,
      name: ep.name,
      air_date: ep.air_date,
    }
  );
}

export function toTvSummary(show: TvDetails): TvSummary {
  return {
    id: show.id,
    name: show.name,
    poster_path: show.poster_path,
    first_air_date: show.first_air_date,
    status: show.status,
    episode_run_time: show.episode_run_time,
    genres: show.genres.map(({ name }) => ({ name })),
    networks: show.networks.map(({ name }) => ({ name })),
    seasons: show.seasons.map(({ season_number, episode_count }) => ({
      season_number,
      episode_count,
    })),
    next_episode_to_air: toEpisodeStub(show.next_episode_to_air),
    last_episode_to_air: toEpisodeStub(show.last_episode_to_air),
    streaming: tvStreamingNames(show),
  };
}

export interface Episode {
  id: number;
  season_number: number;
  episode_number: number;
  name: string;
  overview: string;
  air_date: string | null;
  still_path: string | null;
  runtime: number | null;
}

export interface SeasonDetails {
  season_number: number;
  name: string;
  overview: string;
  poster_path: string | null;
  episodes: Episode[];
}

/** The fields the helpers below read, so any title-like object works. */
type ItemLabel = Pick<
  TmdbListItem,
  "title" | "name" | "release_date" | "first_air_date"
>;

export function itemTitle(item: ItemLabel): string {
  return item.title ?? item.name ?? "Untitled";
}

export function itemDate(item: ItemLabel): string | undefined {
  return item.release_date ?? item.first_air_date;
}

export function itemYear(item: ItemLabel): string {
  const d = itemDate(item);
  return d ? d.slice(0, 4) : "";
}
