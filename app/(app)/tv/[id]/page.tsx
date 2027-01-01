"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CalendarClock,
  Check,
  ChevronRight,
  Pause,
  Play,
  Trash2,
} from "lucide-react";
import Topbar from "@/components/topbar";
import DetailHeader from "@/components/detail-header";
import ActionTile from "@/components/action-tile";
import MustWatchButton from "@/components/must-watch-button";
import CastRow from "@/components/cast-row";
import ProgressBar from "@/components/progress-bar";
import AirStatus from "@/components/air-status";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useLibrary,
  useSetStatus,
  useSetMustWatch,
  useStreamingServices,
  useRemoveFromLibrary,
  useTmdb,
  useWatchedEpisodes,
  useMarkSeason,
  watchedCountBySeason,
  watchedCountByShow,
} from "@/lib/hooks";
import { fmtDate } from "@/lib/format";
import {
  STATUS_LABELS,
  displayTvStatus,
  isMustWatch,
  myStreamingLabels,
  releasedInSeason,
  showProgressColor,
  tvStreamingNames,
  type LibraryStatus,
} from "@/lib/config";
import { seasonEpisodeLabel } from "@/lib/format";
import type { TvDetails } from "@/lib/tmdb-types";

const STATUS_ICONS = {
  watchlist: Bookmark,
  watching: Play,
  completed: Check,
  dropped: Pause,
} satisfies Record<LibraryStatus, unknown>;

export default function TvPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const showId = Number(id);

  const { data: show, isLoading, error } = useTmdb<TvDetails>(`/tv/${id}`);
  const { data: library } = useLibrary();
  const { data: watched } = useWatchedEpisodes();
  const { data: myServices } = useStreamingServices();
  const setStatus = useSetStatus();
  const setMustWatch = useSetMustWatch();
  const removeItem = useRemoveFromLibrary();
  const markSeason = useMarkSeason();
  const [confirmCompletedOpen, setConfirmCompletedOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const item = library?.find(
    (i) => i.tmdb_id === showId && i.media_type === "tv"
  );
  // What the buttons show: a saved Completed doesn't count while there are
  // new episodes out that you haven't seen.
  const shownStatus =
    item &&
    displayTvStatus(item.status, watchedCountByShow(watched).get(showId), show);
  const busy =
    setStatus.isPending ||
    setMustWatch.isPending ||
    removeItem.isPending ||
    markSeason.isPending;
  const seasonCounts = watchedCountBySeason(watched, showId);
  const barColor = showProgressColor(item?.status, show?.status);

  const regularSeasons =
    show?.seasons
      .filter((s) => s.season_number > 0)
      .sort((a, b) => a.season_number - b.season_number) ?? [];
  const specials = show?.seasons.filter((s) => s.season_number === 0) ?? [];
  const totalEpisodes = regularSeasons.reduce(
    (sum, s) => sum + s.episode_count,
    0
  );
  const totalWatched = regularSeasons.reduce(
    (sum, s) => sum + Math.min(seasonCounts.get(s.season_number) ?? 0, s.episode_count),
    0
  );
  // What "Completed" marks: only what has aired, so the show comes back to
  // Watching when the next episode is out.
  const releasedSeasons = show
    ? regularSeasons
        .map((s) => ({
          season_number: s.season_number,
          released: releasedInSeason(show, s),
        }))
        .filter((s) => s.released > 0)
    : [];
  const hasUnaired =
    releasedSeasons.reduce((sum, s) => sum + s.released, 0) < totalEpisodes;
  // "Watching" is derived automatically from episode progress, never tapped directly.
  const manualStatuses: LibraryStatus[] = ["completed"];
  // Once any episode is watched, "Want to Watch" no longer makes sense.
  if (totalWatched === 0) manualStatuses.unshift("watchlist");
  // You can't stop what you never started. Specials count as started, and a
  // show already marked Stopped keeps the button so it can be undone.
  if (seasonCounts.size > 0 || item?.status === "dropped") {
    manualStatuses.push("dropped");
  }

  function toggle(status: LibraryStatus) {
    if (!show) return;
    if (shownStatus === status) {
      removeItem.mutate({ tmdb_id: showId, media_type: "tv" });
    } else {
      setStatus.mutate({
        tmdb_id: showId,
        media_type: "tv",
        status,
        title: show.name,
        poster_path: show.poster_path,
        release_date: show.first_air_date || null,
      });
    }
  }

  function toggleMustWatch() {
    if (!show) return;
    // Wanting to watch a Stopped show again puts it back in play.
    const status =
      item && item.status !== "dropped"
        ? (shownStatus ?? item.status)
        : totalWatched > 0
          ? "watching"
          : "watchlist";
    setMustWatch.mutate({
      tmdb_id: showId,
      media_type: "tv",
      status,
      must_watch: !isMustWatch(item),
      title: show.name,
      poster_path: show.poster_path,
      release_date: show.first_air_date || null,
    });
  }

  /** Tapping "Completed" marks every aired episode watched — confirm first. */
  function handleStatusClick(status: LibraryStatus) {
    if (status === "completed" && shownStatus !== "completed") {
      setConfirmCompletedOpen(true);
      return;
    }
    toggle(status);
  }

  async function confirmMarkCompleted() {
    if (!show) return;
    await Promise.all(
      releasedSeasons.map((s) =>
        markSeason.mutateAsync({
          tmdb_show_id: showId,
          season_number: s.season_number,
          episode_numbers: Array.from(
            { length: s.released },
            (_, i) => i + 1
          ),
          watched: true,
        })
      )
    );
    setStatus.mutate({
      tmdb_id: showId,
      media_type: "tv",
      status: "completed",
      title: show.name,
      poster_path: show.poster_path,
      release_date: show.first_air_date || null,
    });
    setConfirmCompletedOpen(false);
  }

  function confirmRemove() {
    removeItem.mutate({ tmdb_id: showId, media_type: "tv" });
    setConfirmRemoveOpen(false);
  }

  return (
    <>
      <Topbar title={show?.name ?? ""} back />
      <main className="content flex flex-col gap-6 pt-2">
        {isLoading && <Skeleton className="h-44 w-full" />}
        {error && (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        )}

        {show && (
          <>
            <div className="flex flex-col gap-3">
              <DetailHeader
                title={show.name}
                posterPath={show.poster_path}
                lines={[
                  <>
                    {show.first_air_date && `${show.first_air_date.slice(0, 4)} · `}
                    {show.status && (
                      <>
                        <AirStatus status={show.status} />
                        {" · "}
                      </>
                    )}
                    {`${show.number_of_seasons} season${show.number_of_seasons === 1 ? "" : "s"}`}
                  </>,
                  show.genres.map((g) => g.name).join(", "),
                ]}
              >
                {(() => {
                  const mine = myStreamingLabels(show, myServices ?? []);
                  if (mine.length > 0) {
                    return (
                      <span className="flex items-center gap-1 self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold text-success">
                        <Check size={12} strokeWidth={3} /> On {mine.join(", ")}
                      </span>
                    );
                  }
                  const streaming = tvStreamingNames(show);
                  return streaming.length > 0 ? (
                    <span className="self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
                      {streaming.join(", ")}
                    </span>
                  ) : null;
                })()}
              </DetailHeader>

              {/* status chips — tocar de novo remove da lista. "Watching" é automático. */}
              <div
                className={`grid gap-2.5 ${
                  manualStatuses.length === 3 ? "grid-cols-4" : "grid-cols-3"
                }`}
              >
                <MustWatchButton
                  active={isMustWatch(item)}
                  disabled={busy || !library || !watched}
                  locked={shownStatus === "completed"}
                  onClick={toggleMustWatch}
                />
                {manualStatuses.map((status) => {
                  const Icon = STATUS_ICONS[status];
                  return (
                    <ActionTile
                      key={status}
                      active={shownStatus === status}
                      // Nothing aired yet: there's nothing to complete.
                      disabled={
                        busy ||
                        (status === "completed" &&
                          shownStatus !== "completed" &&
                          releasedSeasons.length === 0)
                      }
                      onClick={() => handleStatusClick(status)}
                      icon={<Icon size={20} aria-hidden />}
                      label={STATUS_LABELS[status]}
                    />
                  );
                })}
              </div>
              {setMustWatch.isError && (
                <p role="alert" className="text-center text-xs text-destructive">
                  Couldn&apos;t save. Please try again.
                </p>
              )}
            </div>

            {/* progresso geral */}
            {totalEpisodes > 0 && (
              <div className="rounded-xl bg-card p-3.5">
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="text-sm font-bold">Progress</span>
                  <span className="text-xs text-muted-foreground">
                    {totalWatched}/{totalEpisodes} episodes
                  </span>
                </div>
                <ProgressBar
                  value={totalWatched}
                  max={totalEpisodes}
                  color={barColor}
                />
              </div>
            )}

            {/* próximo episódio a ir ao ar */}
            {show.next_episode_to_air && (
              <div className="flex items-center gap-3 rounded-xl bg-card p-3.5">
                <CalendarClock size={18} className="shrink-0 text-primary" />
                <p className="text-sm">
                  <span className="font-bold">
                    {seasonEpisodeLabel(
                      show.next_episode_to_air.season_number,
                      show.next_episode_to_air.episode_number
                    )}
                  </span>{" "}
                  airs {fmtDate(show.next_episode_to_air.air_date)}
                </p>
              </div>
            )}

            {/* temporadas */}
            <section>
              <h2 className="mb-3 text-base font-bold">Seasons</h2>
              <div className="flex flex-col gap-2">
                {[...regularSeasons, ...specials].map((season) => {
                  const seen = Math.min(
                    seasonCounts.get(season.season_number) ?? 0,
                    season.episode_count
                  );
                  return (
                    <Link
                      key={season.id}
                      href={`/tv/${showId}/season/${season.season_number}`}
                      className="flex items-center gap-3 rounded-xl bg-card p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {season.name}
                          {season.air_date && (
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              · {season.air_date.slice(0, 4)}
                            </span>
                          )}
                        </p>
                        <p className="mb-1.5 text-xs text-muted-foreground">
                          {seen}/{season.episode_count} watched
                        </p>
                        <ProgressBar value={seen} max={season.episode_count} />
                      </div>
                      <ChevronRight
                        size={18}
                        className="shrink-0 text-muted-foreground"
                      />
                    </Link>
                  );
                })}
              </div>
            </section>

            {show.overview && (
              <section>
                <h2 className="mb-2 text-base font-bold">Synopsis</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {show.overview}
                </p>
              </section>
            )}

            <CastRow cast={show.credits?.cast ?? []} />

            {item && (
              <button
                onClick={() => setConfirmRemoveOpen(true)}
                disabled={busy}
                className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-60"
              >
                <Trash2 size={13} /> Remove from list
              </button>
            )}

            <Dialog
              open={confirmCompletedOpen}
              onOpenChange={setConfirmCompletedOpen}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {hasUnaired
                      ? "Mark all aired episodes watched?"
                      : "Mark all episodes watched?"}
                  </DialogTitle>
                  <DialogDescription>
                    {hasUnaired
                      ? `This marks every episode of ${show.name} that has aired as watched and moves it to Completed. It goes back to Watching when a new episode is out.`
                      : `This marks every episode of ${show.name} as watched and moves it to Completed.`}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmCompletedOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={confirmMarkCompleted} disabled={busy}>
                    Mark all watched
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Remove from My List?</DialogTitle>
                  <DialogDescription>
                    {show.name} will be removed from your list. Your watched
                    episodes stay recorded, in case you add it back later.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmRemoveOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={confirmRemove}>
                    Remove
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </main>
    </>
  );
}
