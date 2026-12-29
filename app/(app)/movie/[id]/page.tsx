"use client";

import { use } from "react";
import { Bookmark, Check, Layers } from "lucide-react";
import Topbar from "@/components/topbar";
import DetailHeader from "@/components/detail-header";
import MustWatchButton from "@/components/must-watch-button";
import CastRow from "@/components/cast-row";
import CollectionRow from "@/components/collection-row";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useLibrary,
  useSetStatus,
  useSetMustWatch,
  useStreamingServices,
  useRemoveFromLibrary,
  useTmdb,
} from "@/lib/hooks";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { MovieDetails } from "@/lib/tmdb-types";
import {
  collectionPart,
  isMustWatch,
  movieAvailability,
  myStreamingLabels,
  type LibraryStatus,
} from "@/lib/config";

export default function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const movieId = Number(id);

  const { data: movie, isLoading, error } = useTmdb<MovieDetails>(`/movie/${id}`);
  const { data: library } = useLibrary();
  const setStatus = useSetStatus();
  const setMustWatch = useSetMustWatch();
  const removeItem = useRemoveFromLibrary();
  const { data: myServices } = useStreamingServices();

  const item = library?.find(
    (i) => i.tmdb_id === movieId && i.media_type === "movie"
  );
  const part = collectionPart(movie?.collection, movieId);
  const busy =
    setStatus.isPending || setMustWatch.isPending || removeItem.isPending;

  function toggle(status: LibraryStatus) {
    if (!movie) return;
    if (item?.status === status) {
      removeItem.mutate({ tmdb_id: movieId, media_type: "movie" });
    } else {
      setStatus.mutate({
        tmdb_id: movieId,
        media_type: "movie",
        status,
        title: movie.title,
        poster_path: movie.poster_path,
        release_date: movie.release_date || null,
      });
    }
  }

  function toggleMustWatch() {
    if (!movie) return;
    setMustWatch.mutate({
      tmdb_id: movieId,
      media_type: "movie",
      status: "watchlist",
      must_watch: !isMustWatch(item),
      title: movie.title,
      poster_path: movie.poster_path,
      release_date: movie.release_date || null,
    });
  }

  return (
    <>
      <Topbar title={movie?.title ?? ""} back />
      <main className="content flex flex-col gap-6 pt-2">
        {isLoading && <Skeleton className="h-44 w-full" />}
        {error && (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        )}

        {movie && (
          <>
            <div className="flex flex-col gap-3">
              <DetailHeader
                title={movie.title}
                posterPath={movie.poster_path}
                lines={[
                  fmtDate(movie.release_date),
                  [
                    movie.runtime ? `${movie.runtime} min` : null,
                    movie.genres.map((g) => g.name).join(", ") || null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                ]}
              >
                {(() => {
                  const mine = myStreamingLabels(movie, myServices ?? []);
                  if (mine.length > 0) {
                    return (
                      <span className="flex items-center gap-1 self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold text-success">
                        <Check size={12} strokeWidth={3} /> On {mine.join(", ")}
                      </span>
                    );
                  }
                  const availability = movieAvailability(movie);
                  return availability.kind !== "unknown" ? (
                    <span className="self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
                      {availability.label}
                    </span>
                  ) : null;
                })()}

                {part && (
                  <span className="flex items-center gap-1 self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold">
                    <Layers size={12} strokeWidth={2.5} aria-hidden /> Part {part} of{" "}
                    {movie.collection?.parts.length}
                  </span>
                )}

                {/* já visto = não faz mais sentido "quero muito ver" */}
                {library && item?.status !== "completed" && (
                  <MustWatchButton
                    active={isMustWatch(item)}
                    disabled={busy}
                    failed={setMustWatch.isError}
                    onClick={toggleMustWatch}
                  />
                )}
              </DetailHeader>

              {/* actions: tocar de novo remove da lista */}
              <div className="grid grid-cols-2 gap-3">
                <ActionButton
                  active={item?.status === "watchlist"}
                  disabled={busy}
                  onClick={() => toggle("watchlist")}
                  icon={<Bookmark size={16} />}
                  label="Want to Watch"
                />
                <ActionButton
                  active={item?.status === "completed"}
                  disabled={busy}
                  onClick={() => toggle("completed")}
                  icon={<Check size={16} />}
                  label="Watched"
                />
              </div>

              {item?.status === "completed" && (
                <p className="text-center text-xs text-muted-foreground">
                  Watched {fmtDateTime(item.updated_at)}
                </p>
              )}
            </div>

            {movie.overview && (
              <section>
                <h2 className="mb-2 text-base font-bold">Synopsis</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {movie.overview}
                </p>
              </section>
            )}

            {movie.collection && (
              <CollectionRow
                collection={movie.collection}
                movieId={movieId}
                library={library}
              />
            )}

            <CastRow cast={movie.credits?.cast ?? []} />
          </>
        )}
      </main>
    </>
  );
}

function ActionButton({
  active,
  disabled,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-60 ${
        active ? "bg-primary text-primary-foreground" : "bg-secondary"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
