"use client";

import { useEffect, useRef } from "react";
import PosterCard from "@/components/poster-card";
import { collectionPart, isMustWatch } from "@/lib/config";
import type { LibraryItem } from "@/lib/hooks";
import type { MovieCollection } from "@/lib/tmdb-types";

/** Movie page: every movie of the collection in order, marking this one. */
export default function CollectionRow({
  collection,
  movieId,
  library,
}: {
  collection: MovieCollection;
  movieId: number;
  library: LibraryItem[] | undefined;
}) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Long collections: start with this movie in view.
  useEffect(() => {
    const row = rowRef.current;
    const current = row?.querySelector<HTMLElement>("[data-current]");
    if (!row || !current) return;
    const offset =
      current.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - current.clientWidth) / 2;
  }, [collection.id, movieId]);

  if (collection.parts.length < 2) return null;

  const saved = new Map(
    (library ?? [])
      .filter((i) => i.media_type === "movie")
      .map((i) => [i.tmdb_id, i])
  );
  const isWatched = (id: number) => saved.get(id)?.status === "completed";
  const watched = collection.parts.filter((p) => isWatched(p.id)).length;

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{collection.name}</h2>
        {library && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {watched} of {collection.parts.length} watched
          </span>
        )}
      </div>
      {/* extra vertical padding so the current movie's outline isn't cut off */}
      <div
        ref={rowRef}
        className="hscroll"
        style={{ padding: "4px 16px", marginTop: -4, marginBottom: -4 }}
      >
        {collection.parts.map((p) => {
          const current = p.id === movieId;
          return (
            <div key={p.id} data-current={current || undefined} className="shrink-0">
              <PosterCard
                id={p.id}
                mediaType="movie"
                title={p.title}
                posterPath={p.poster_path}
                sub={current ? "You are here" : p.release_date?.slice(0, 4) || "TBA"}
                width={82}
                status={saved.get(p.id)?.status}
                mustWatch={isMustWatch(saved.get(p.id))}
                part={collectionPart(collection, p.id)}
                current={current}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
