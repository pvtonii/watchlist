"use client";

import { useMemo } from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useQueries,
  type QueryClient,
} from "@tanstack/react-query";
import { getSupabase } from "@/lib/supabase/client";
import {
  COLLECTION_PARTS_BATCH,
  DEFAULT_STREAMING_SERVICES,
  displayTvStatus,
} from "@/lib/config";
import type { LibraryStatus, StreamingServiceId } from "@/lib/config";
import { toTvSummary } from "@/lib/tmdb-types";
import type {
  CollectionPartsResponse,
  MediaType,
  MovieDetails,
  TvDetails,
  TvSummary,
} from "@/lib/tmdb-types";

/* ---------------- Types (DB rows) ---------------- */

export interface LibraryItem {
  id: string;
  user_id: string;
  tmdb_id: number;
  media_type: MediaType;
  status: LibraryStatus;
  title: string;
  poster_path: string | null;
  release_date: string | null;
  /** Optional: copies saved on the device before v1.25.0 don't have it. */
  must_watch?: boolean;
  created_at: string;
  updated_at: string;
}

export interface WatchedEpisode {
  tmdb_show_id: number;
  season_number: number;
  episode_number: number;
  watched_at: string;
}

/* ---------------- TMDB (via our API routes) ---------------- */

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export function useTmdb<T>(path: string | null) {
  return useQuery<T>({
    queryKey: ["tmdb", path],
    enabled: path !== null,
    queryFn: () => fetchJson<T>(`/api/tmdb${path}`),
  });
}

function tvSummaryOptions(queryClient: QueryClient, id: number) {
  return queryOptions({
    queryKey: ["tv-summary", id],
    queryFn: async (): Promise<TvSummary> => {
      const show = await fetchJson<TvDetails>(`/api/tmdb/tv/${id}`);
      queryClient.setQueryData(["tmdb", `/tv/${id}`], show);
      return toTvSummary(show);
    },
    staleTime: 15 * 60_000,
  });
}

/**
 * Summaries of several TV shows at once (Home / Library / Profile). Cached
 * under its own key because it's persisted to the device; the full response
 * still feeds the show's detail page, so opening it from a list is instant.
 */
export function useTvDetailsMany(ids: number[]) {
  const queryClient = useQueryClient();
  return useQueries({
    queries: ids.map((id) => tvSummaryOptions(queryClient, id)),
  });
}

/** Details of several movies at once (Library genre/year). */
export function useMovieDetailsMany(ids: number[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["tmdb", `/movie/${id}`],
      queryFn: () => fetchJson<MovieDetails>(`/api/tmdb/movie/${id}`),
      staleTime: 15 * 60_000,
    })),
  });
}

interface PartRequest {
  id: number;
  resolve: (part: number | null) => void;
  reject: (error: unknown) => void;
}
let partQueue: PartRequest[] = [];

/** Posters ask one by one; the ones on screen together go in few requests. */
function fetchCollectionPart(id: number): Promise<number | null> {
  return new Promise((resolve, reject) => {
    partQueue.push({ id, resolve, reject });
    if (partQueue.length === 1) setTimeout(flushPartQueue, 30);
  });
}

function flushPartQueue() {
  const queue = partQueue;
  partQueue = [];
  for (let i = 0; i < queue.length; i += COLLECTION_PARTS_BATCH) {
    const batch = queue.slice(i, i + COLLECTION_PARTS_BATCH);
    fetchJson<CollectionPartsResponse>(
      `/api/tmdb/collection-parts?ids=${batch.map((r) => r.id).join(",")}`
    ).then(
      ({ parts }) => {
        for (const { id, resolve, reject } of batch) {
          const part = parts[id];
          if (part === undefined) reject(new Error("Collection lookup failed"));
          else resolve(part);
        }
      },
      (error) => batch.forEach((r) => r.reject(error))
    );
  }
}

/** Movie's number in its collection (poster badge). Pass null to skip. */
export function useCollectionPart(movieId: number | null) {
  return useQuery<number | null>({
    queryKey: ["collection-part", movieId],
    enabled: movieId !== null,
    queryFn: () => fetchCollectionPart(movieId!),
    staleTime: 24 * 60 * 60_000,
  });
}

/**
 * Without a valid session, RLS answers "zero rows" instead of an error, and
 * that empty list would overwrite the good copy saved on the device. Local
 * check — it only touches the network when the token needs renewing.
 */
async function requireSession() {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("Not signed in");
}

/* ---------------- Library ---------------- */

export function useLibrary() {
  return useQuery<LibraryItem[]>({
    queryKey: ["library"],
    queryFn: async () => {
      await requireSession();
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from("library_items")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as LibraryItem[];
    },
  });
}

export interface SetStatusInput {
  tmdb_id: number;
  media_type: MediaType;
  status: LibraryStatus;
  title: string;
  poster_path: string | null;
  release_date: string | null;
}

export function useSetStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    // One at a time, so quick taps can't land out of order.
    scope: { id: "library-status" },
    // Offline: fail now, like the episodes, instead of saving later alone.
    networkMode: "always",
    mutationFn: async (input: SetStatusInput) => {
      const supabase = getSupabase();
      const { data: userData, error: userError } =
        await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Not signed in");
      const { error } = await supabase.from("library_items").upsert(
        { ...input, user_id: userData.user.id },
        { onConflict: "user_id,tmdb_id,media_type" }
      );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library"] }),
  });
}

/** Marks/unmarks Must Watch, saving the title to the library if needed. */
export function useSetMustWatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SetStatusInput & { must_watch: boolean }) => {
      const supabase = getSupabase();
      const { data: userData, error: userError } =
        await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Not signed in");
      const { error } = await supabase.from("library_items").upsert(
        { ...input, user_id: userData.user.id },
        { onConflict: "user_id,tmdb_id,media_type" }
      );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library"] }),
  });
}

export function useRemoveFromLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { tmdb_id: number; media_type: MediaType }) => {
      const supabase = getSupabase();
      const { error } = await supabase
        .from("library_items")
        .delete()
        .eq("tmdb_id", input.tmdb_id)
        .eq("media_type", input.media_type);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library"] }),
  });
}

/* ---------------- Settings ---------------- */

/** Streaming services the user has. No row yet = the default list. */
export function useStreamingServices() {
  return useQuery<StreamingServiceId[]>({
    queryKey: ["streaming-services"],
    queryFn: async () => {
      await requireSession();
      const { data, error } = await getSupabase()
        .from("user_settings")
        .select("streaming_services")
        .maybeSingle();
      if (error) throw error;
      return data?.streaming_services ?? DEFAULT_STREAMING_SERVICES;
    },
  });
}

export function useSetStreamingServices() {
  const queryClient = useQueryClient();
  const queryKey = ["streaming-services"];
  return useMutation({
    // One save at a time, so quick taps can't land out of order.
    scope: { id: "streaming-services" },
    mutationFn: async (services: StreamingServiceId[]) => {
      const supabase = getSupabase();
      const { data: userData, error: userError } =
        await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("user_settings")
        .upsert({ user_id: userData.user.id, streaming_services: services });
      if (error) throw error;
    },
    onMutate: async (services) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, services);
    },
    // On failure this also brings back what's really saved.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: queryKey }) <= 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
    mutationKey: queryKey,
  });
}

/* ---------------- Watched episodes ---------------- */

/** All watched-episode rows for the user. Paginated: Supabase caps a single
 * request at 1000 rows, and heavy users can pass that. */
export function useWatchedEpisodes() {
  return useQuery<WatchedEpisode[]>({
    queryKey: ["watched-episodes"],
    queryFn: async () => {
      await requireSession();
      const supabase = getSupabase();
      const pageSize = 1000;
      const rows: WatchedEpisode[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("watched_episodes")
          .select("tmdb_show_id, season_number, episode_number, watched_at")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        rows.push(...(data as WatchedEpisode[]));
        if (data.length < pageSize) break;
      }
      return rows;
    },
  });
}

const WATCHED_KEY = ["watched-episodes"];

interface EpisodesInput {
  tmdb_show_id: number;
  season_number: number;
  episode_numbers: number[];
  watched: boolean;
}

/**
 * Shared by both episode mutations: the check shows up on tap, before the
 * server answers. If saving fails, only that change is undone, so other taps
 * still being saved stay as they are.
 */
function useOptimisticEpisodes() {
  const queryClient = useQueryClient();
  const update = (fn: (rows: WatchedEpisode[]) => WatchedEpisode[]) =>
    queryClient.setQueryData<WatchedEpisode[]>(
      WATCHED_KEY,
      (rows) => rows && fn(rows)
    );

  return {
    async apply(input: EpisodesInput) {
      // A refetch already on its way would bring back the old state.
      await queryClient.cancelQueries({ queryKey: WATCHED_KEY });
      const numbers = new Set(input.episode_numbers);
      const matches = (r: WatchedEpisode) =>
        r.tmdb_show_id === input.tmdb_show_id &&
        r.season_number === input.season_number &&
        numbers.has(r.episode_number);
      const before = (
        queryClient.getQueryData<WatchedEpisode[]>(WATCHED_KEY) ?? []
      ).filter(matches);

      if (input.watched) {
        const already = new Set(before.map((r) => r.episode_number));
        const watched_at = new Date().toISOString();
        update((rows) => [
          ...rows,
          ...input.episode_numbers
            .filter((n) => !already.has(n))
            .map((episode_number) => ({
              tmdb_show_id: input.tmdb_show_id,
              season_number: input.season_number,
              episode_number,
              watched_at,
            })),
        ]);
      } else {
        update((rows) => rows.filter((r) => !matches(r)));
      }
      return {
        undo: () => update((rows) => [...rows.filter((r) => !matches(r)), ...before]),
      };
    },
    /**
     * Only the last pending save refetches, so quick taps don't flicker.
     * Not awaited: offline the refetch waits for the connection, and would
     * hold back the error message and the next saves.
     */
    settle() {
      if (queryClient.isMutating({ mutationKey: WATCHED_KEY }) <= 1) {
        void queryClient.invalidateQueries({ queryKey: WATCHED_KEY });
      }
    },
  };
}

/** `scopeId`: saves sharing it go one at a time, in the order you tapped. */
export function useToggleEpisode(scopeId?: string) {
  const optimistic = useOptimisticEpisodes();
  return useMutation({
    mutationKey: WATCHED_KEY,
    scope: scopeId ? { id: scopeId } : undefined,
    // Offline: fail right away and undo, instead of looking saved.
    networkMode: "always",
    mutationFn: async (input: {
      tmdb_show_id: number;
      season_number: number;
      episode_number: number;
      watched: boolean;
    }) => {
      const supabase = getSupabase();
      if (input.watched) {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();
        if (userError || !userData.user) throw new Error("Not signed in");
        const { error } = await supabase.from("watched_episodes").upsert(
          {
            user_id: userData.user.id,
            tmdb_show_id: input.tmdb_show_id,
            season_number: input.season_number,
            episode_number: input.episode_number,
          },
          {
            onConflict: "user_id,tmdb_show_id,season_number,episode_number",
            ignoreDuplicates: true,
          }
        );
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("watched_episodes")
          .delete()
          .eq("tmdb_show_id", input.tmdb_show_id)
          .eq("season_number", input.season_number)
          .eq("episode_number", input.episode_number);
        if (error) throw error;
      }
    },
    onMutate: (input) => optimistic.apply({ ...input, episode_numbers: [input.episode_number] }),
    onError: (_error, _input, context) => context?.undo(),
    onSettled: () => optimistic.settle(),
  });
}

/** Mark/unmark a whole season at once. */
export function useMarkSeason(scopeId?: string) {
  const optimistic = useOptimisticEpisodes();
  return useMutation({
    mutationKey: WATCHED_KEY,
    scope: scopeId ? { id: scopeId } : undefined,
    // Offline: fail right away and undo, instead of looking saved.
    networkMode: "always",
    mutationFn: async (input: EpisodesInput) => {
      const supabase = getSupabase();
      if (input.watched) {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();
        if (userError || !userData.user) throw new Error("Not signed in");
        const rows = input.episode_numbers.map((episode_number) => ({
          user_id: userData.user.id,
          tmdb_show_id: input.tmdb_show_id,
          season_number: input.season_number,
          episode_number,
        }));
        const { error } = await supabase.from("watched_episodes").upsert(rows, {
          onConflict: "user_id,tmdb_show_id,season_number,episode_number",
          ignoreDuplicates: true,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("watched_episodes")
          .delete()
          .eq("tmdb_show_id", input.tmdb_show_id)
          .eq("season_number", input.season_number);
        if (error) throw error;
      }
    },
    onMutate: (input) => optimistic.apply(input),
    onError: (_error, _input, context) => context?.undo(),
    onSettled: () => optimistic.settle(),
  });
}

/* ---------------- Derived helpers ---------------- */

/** watched count per show id (excludes specials / season 0). */
export function watchedCountByShow(rows: WatchedEpisode[] | undefined) {
  const map = new Map<number, number>();
  for (const row of rows ?? []) {
    if (row.season_number === 0) continue;
    map.set(row.tmdb_show_id, (map.get(row.tmdb_show_id) ?? 0) + 1);
  }
  return map;
}

/**
 * Status for a poster's badge: a completed show with new episodes out reads
 * as Watching (displayTvStatus). Only completed shows look anything up.
 */
export function useDisplayStatus(
  id: number,
  mediaType: MediaType,
  saved: LibraryStatus | undefined
): LibraryStatus | undefined {
  const queryClient = useQueryClient();
  const check = mediaType === "tv" && saved === "completed";
  const { data: watched } = useWatchedEpisodes();
  const { data: show } = useQuery({
    ...tvSummaryOptions(queryClient, id),
    enabled: check,
  });
  const seen = useMemo(
    () => (check ? watchedCountByShow(watched).get(id) : undefined),
    [check, watched, id]
  );
  return check ? displayTvStatus(saved, seen, show) : saved;
}

/** most recent watched_at per show id (excludes specials / season 0, like watchedCountByShow). */
export function lastWatchedByShow(rows: WatchedEpisode[] | undefined) {
  const map = new Map<number, string>();
  for (const row of rows ?? []) {
    if (row.season_number === 0) continue;
    const existing = map.get(row.tmdb_show_id);
    if (!existing || row.watched_at > existing) {
      map.set(row.tmdb_show_id, row.watched_at);
    }
  }
  return map;
}

/** watched count per season for one show. */
export function watchedCountBySeason(
  rows: WatchedEpisode[] | undefined,
  showId: number
) {
  const map = new Map<number, number>();
  for (const row of rows ?? []) {
    if (row.tmdb_show_id !== showId) continue;
    map.set(row.season_number, (map.get(row.season_number) ?? 0) + 1);
  }
  return map;
}

/** watched_at per episode number, for one show/season. */
export function watchedDateByEpisode(
  rows: WatchedEpisode[] | undefined,
  showId: number,
  seasonNumber: number
) {
  const map = new Map<number, string>();
  for (const row of rows ?? []) {
    if (row.tmdb_show_id !== showId || row.season_number !== seasonNumber)
      continue;
    map.set(row.episode_number, row.watched_at);
  }
  return map;
}

