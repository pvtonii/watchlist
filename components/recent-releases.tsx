"use client";

import { ChevronDown } from "lucide-react";
import PosterCard from "@/components/poster-card";
import { Skeleton } from "@/components/ui/skeleton";
import { RECENT_DAYS, type LibraryStatus } from "@/lib/config";
import { fmtDateShort } from "@/lib/format";
import { useTmdb } from "@/lib/hooks";
import {
  itemTitle,
  type MediaType,
  type RecentReleasesResponse,
} from "@/lib/tmdb-types";

/** Search: collapsible "what came out lately". Only loads once opened. */
export default function RecentReleases({
  mediaType,
  open,
  onToggle,
  statusByKey,
  mustWatchKeys,
}: {
  mediaType: MediaType;
  open: boolean;
  onToggle: () => void;
  /** `${media_type}-${tmdb_id}` → status, for everything already saved. */
  statusByKey: Map<string, LibraryStatus>;
  /** Same keys, only the ones marked Must Watch. */
  mustWatchKeys: Set<string>;
}) {
  const { data, isLoading, error } = useTmdb<RecentReleasesResponse>(
    open ? `/recent?media=${mediaType}` : null
  );

  return (
    <section>
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between py-1 text-left"
        aria-expanded={open}
      >
        <span>
          <h2 className="text-base font-bold">
            {mediaType === "tv" ? "New TV Shows" : "New Movies"}
          </h2>
          <span className="text-xs text-muted-foreground">
            {mediaType === "tv" ? "On streaming" : "In theaters"} · last{" "}
            {RECENT_DAYS} days
          </span>
        </span>
        <ChevronDown
          size={18}
          className={`text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="mt-3">
          {error ? (
            <p className="text-sm text-destructive">
              Couldn&apos;t load new releases. Please try again later.
            </p>
          ) : isLoading ? (
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[2/3] w-full rounded-lg" />
              ))}
            </div>
          ) : data?.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing new in the last {RECENT_DAYS} days.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-x-3 gap-y-5">
              {data?.items.map((r) => (
                <PosterCard
                  key={r.id}
                  id={r.id}
                  mediaType={mediaType}
                  title={itemTitle(r)}
                  posterPath={r.poster_path}
                  sub={
                    r.season_number
                      ? `Season ${r.season_number} · ${fmtDateShort(r.released_on)}`
                      : fmtDateShort(r.released_on)
                  }
                  status={statusByKey.get(`${mediaType}-${r.id}`)}
                  mustWatch={mustWatchKeys.has(`${mediaType}-${r.id}`)}
                  rating={r.vote_average}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
