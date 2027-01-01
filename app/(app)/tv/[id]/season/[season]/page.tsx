"use client";

import { use, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import Topbar from "@/components/topbar";
import ProgressBar from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useLibrary,
  useSetStatus,
  useTmdb,
  useToggleEpisode,
  useMarkSeason,
  useWatchedEpisodes,
  watchedCountByShow,
  watchedDateByEpisode,
} from "@/lib/hooks";
import { fmtDate, fmtDateTime } from "@/lib/format";
import {
  ENDED_TV_STATUSES,
  deriveTvLibraryStatus,
  type LibraryStatus,
} from "@/lib/config";
import type { SeasonDetails, TvDetails } from "@/lib/tmdb-types";

export default function SeasonPage({
  params,
}: {
  params: Promise<{ id: string; season: string }>;
}) {
  const { id, season } = use(params);
  const showId = Number(id);
  const seasonNumber = Number(season);

  const { data, isLoading, error } = useTmdb<SeasonDetails>(
    `/tv/${id}/season/${season}`
  );
  const { data: show } = useTmdb<TvDetails>(`/tv/${id}`);
  const { data: watched } = useWatchedEpisodes();
  const { data: library } = useLibrary();
  const saveScope = `episodes-${showId}-${seasonNumber}`;
  const toggleEpisode = useToggleEpisode(saveScope);
  const markSeason = useMarkSeason(saveScope);
  const setStatus = useSetStatus();
  // Status being saved: `library` only catches up after the server answers.
  const savingStatus = useRef<LibraryStatus | null>(null);
  // Episodes marked just now → animation delay in ms. Keeps the animation to
  // what you tapped; opening the screen shows everything still.
  const [justMarked, setJustMarked] = useState<Map<number, number>>(new Map());

  const watchedSet = useMemo(
    () =>
      new Set(
        (watched ?? [])
          .filter(
            (w) =>
              w.tmdb_show_id === showId && w.season_number === seasonNumber
          )
          .map((w) => w.episode_number)
      ),
    [watched, showId, seasonNumber]
  );

  const watchedDates = watchedDateByEpisode(watched, showId, seasonNumber);

  const episodes = data?.episodes ?? [];
  // Local date (YYYY-MM-DD): in UTC, tomorrow's episode would count as aired
  // every evening in the US.
  const today = new Date().toLocaleDateString("en-CA");
  const isUnaired = (airDate: string | null) => !airDate || airDate > today;
  // What "Mark all watched" marks: only what has aired, so the show comes back
  // to Watching when the next episode is out. Old shows can miss some dates.
  const showEnded = show ? ENDED_TV_STATUSES.includes(show.status) : false;
  const markable = episodes
    .filter((e) => (showEnded && !e.air_date) || !isUnaired(e.air_date))
    .map((e) => e.episode_number);
  const allWatched =
    markable.length > 0
      ? markable.every((n) => watchedSet.has(n))
      : watchedSet.size > 0;

  const showWatchedCount = watchedCountByShow(watched).get(showId) ?? 0;

  /**
   * Keeps the show's library status honest with real progress: caught up on
   * everything released so far → Completed, anything less → Watching (Want
   * to Watch/Stopped/no entry all resume into Watching once you touch an
   * episode). Uses episodes actually released (not TMDB's full listed total,
   * which can include a season's not-yet-aired episodes) — see
   * deriveTvLibraryStatus. Specials (season 0) never drive this.
   */
  function syncShowStatus(newShowWatchedCount: number) {
    if (!show || seasonNumber === 0) return;
    const inLibrary = library?.find(
      (i) => i.tmdb_id === showId && i.media_type === "tv"
    );
    const nextStatus = deriveTvLibraryStatus(newShowWatchedCount, show);
    if ((savingStatus.current ?? inLibrary?.status) === nextStatus) return;

    savingStatus.current = nextStatus;
    setStatus.mutate(
      {
        tmdb_id: showId,
        media_type: "tv",
        status: nextStatus,
        title: show.name,
        poster_path: show.poster_path,
        release_date: show.first_air_date || null,
      },
      // Runs for the latest call only, once `library` is up to date again.
      {
        onSettled: () => {
          savingStatus.current = null;
        },
      }
    );
  }

  /** Several at once light up one after the other, in 0.4s at most. */
  function animateMarks(episodeNumbers: number[]) {
    const step = Math.min(45, 400 / episodeNumbers.length);
    setJustMarked((prev) => {
      const next = new Map(prev);
      episodeNumbers.forEach((n, i) => next.set(n, Math.round(i * step)));
      return next;
    });
  }

  /** Any new tap is a retry: drop the old "couldn't save" message. */
  function clearSaveError() {
    if (toggleEpisode.isError) toggleEpisode.reset();
    if (markSeason.isError) markSeason.reset();
  }

  function handleToggle(episodeNumber: number) {
    clearSaveError();
    const watchedNow = watchedSet.has(episodeNumber);
    const newWatched = !watchedNow;

    // Marking an episode watched also marks every earlier unwatched episode
    // of this same season. Unmarking only touches the tapped episode.
    if (newWatched) {
      const toMark = episodes
        .map((e) => e.episode_number)
        .filter((n) => n <= episodeNumber && !watchedSet.has(n));
      animateMarks(toMark);
      if (toMark.length > 1) {
        markSeason.mutate({
          tmdb_show_id: showId,
          season_number: seasonNumber,
          episode_numbers: toMark,
          watched: true,
        });
        syncShowStatus(showWatchedCount + toMark.length);
        return;
      }
    }

    toggleEpisode.mutate({
      tmdb_show_id: showId,
      season_number: seasonNumber,
      episode_number: episodeNumber,
      watched: newWatched,
    });
    syncShowStatus(showWatchedCount + (newWatched ? 1 : -1));
  }

  function handleMarkAll() {
    clearSaveError();
    const toMark = markable.filter((n) => !watchedSet.has(n));
    if (!allWatched) animateMarks(toMark);
    markSeason.mutate({
      tmdb_show_id: showId,
      season_number: seasonNumber,
      // Unmarking clears the whole season, aired or not.
      episode_numbers: allWatched
        ? episodes.map((e) => e.episode_number)
        : toMark,
      watched: !allWatched,
    });
    syncShowStatus(
      showWatchedCount + (allWatched ? -watchedSet.size : toMark.length)
    );
  }

  return (
    <>
      <Topbar title={data?.name ?? `Season ${seasonNumber}`} back />
      <main className="content flex flex-col gap-4 pt-2">
        {isLoading && <Skeleton className="h-60 w-full" />}
        {error && (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        )}

        {episodes.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {watchedSet.size}/{episodes.length} watched
              </p>
              <Button
                size="sm"
                variant={allWatched ? "secondary" : "default"}
                disabled={!watched || (markable.length === 0 && !allWatched)}
                onClick={handleMarkAll}
                className="font-bold"
              >
                {allWatched ? "Unmark all" : "Mark all watched"}
              </Button>
            </div>

            <ProgressBar value={watchedSet.size} max={episodes.length} />

            {(toggleEpisode.isError || markSeason.isError) && (
              <p role="alert" className="text-sm text-destructive">
                Couldn&apos;t save. Check your connection and try again.
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              {episodes.map((ep) => {
                const isWatched = watchedSet.has(ep.episode_number);
                const delay = justMarked.get(ep.episode_number);
                const unaired = isUnaired(ep.air_date);
                return (
                  <div
                    key={ep.id}
                    data-just-marked={isWatched && delay !== undefined}
                    style={{ "--mark-delay": `${delay ?? 0}ms` } as CSSProperties}
                    className={`episode-row flex items-center gap-3 rounded-xl bg-card p-3 ${
                      unaired ? "opacity-55" : ""
                    }`}
                  >
                    <button
                      onClick={() => handleToggle(ep.episode_number)}
                      disabled={!watched}
                      aria-label={`Episode ${ep.episode_number} watched`}
                      aria-pressed={isWatched}
                      className="episode-check"
                    >
                      {isWatched && (
                        <span className="episode-check-fill">
                          <Check size={16} strokeWidth={3.5} aria-hidden />
                        </span>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {ep.episode_number}. {ep.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {fmtDate(ep.air_date)}
                        {ep.runtime ? ` · ${ep.runtime} min` : ""}
                        {unaired ? " · not aired yet" : ""}
                      </p>
                      {isWatched && (
                        <p className="text-[11px] text-primary">
                          Watched {fmtDateTime(watchedDates.get(ep.episode_number))}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </>
  );
}
