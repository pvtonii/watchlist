"use client";

import Image from "next/image";
import Link from "next/link";
import { Film, Star } from "lucide-react";
import MustWatchBadge from "@/components/must-watch-badge";
import PartBadge from "@/components/part-badge";
import StatusBadge from "@/components/status-badge";
import { tmdbPoster, type LibraryStatus } from "@/lib/config";
import { useCollectionPart, useDisplayStatus } from "@/lib/hooks";
import type { MediaType } from "@/lib/tmdb-types";

export default function PosterCard({
  id,
  mediaType,
  title,
  posterPath,
  sub,
  width,
  status,
  mustWatch,
  rating,
  freeLabel,
  part,
  current,
}: {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  sub?: string;
  /** Fixed width for horizontal rows; omit for fluid width in grids. */
  width?: number;
  /** Your saved status for it, shown as a badge. Omit when it isn't in your list. */
  status?: LibraryStatus;
  /** Shows the Must Watch flame badge. */
  mustWatch?: boolean;
  /** TMDB vote_average (0-10) — shown as a community rating badge. */
  rating?: number;
  /** Name of a free (ad-supported) provider, e.g. "Tubi" — shown as a badge. */
  freeLabel?: string;
  /** Number in its collection. Omit and movies look it up by themselves. */
  part?: number | null;
  /** Outlines the card: it's the title already open. */
  current?: boolean;
}) {
  const poster = tmdbPoster(posterPath);
  const { data: lookedUpPart } = useCollectionPart(
    mediaType === "movie" && part === undefined ? id : null
  );
  const shownStatus = useDisplayStatus(id, mediaType, status);
  const partNumber = part === undefined ? lookedUpPart : part;

  return (
    <Link
      href={`/${mediaType}/${id}`}
      className="block shrink-0"
      aria-current={current ? "page" : undefined}
      style={width ? { width } : undefined}
    >
      <div
        className={`relative aspect-[2/3] overflow-hidden rounded-lg bg-secondary ${
          current ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
        }`}
      >
        {poster ? (
          <Image
            src={poster}
            alt={title}
            fill
            sizes={width ? `${width}px` : "33vw"}
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Film size={28} />
          </div>
        )}
        {mustWatch && <MustWatchBadge />}
        {shownStatus && <StatusBadge status={shownStatus} />}
        {typeof rating === "number" && rating > 0 && (
          <div className="absolute bottom-1.5 left-1.5 flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 text-white shadow">
            <Star size={10} className="fill-yellow-400 text-yellow-400" />
            <span className="text-[10px] font-bold leading-none">
              {rating.toFixed(1)}
            </span>
          </div>
        )}
        {(freeLabel || partNumber) && (
          <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
            {freeLabel && (
              <div
                title={`Free on ${freeLabel}`}
                className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow"
              >
                Free
              </div>
            )}
            {partNumber && <PartBadge part={partNumber} />}
          </div>
        )}
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-tight font-semibold">
        {title}
      </p>
      {sub && (
        <p
          className={`mt-0.5 line-clamp-2 text-[11px] ${
            current ? "font-bold text-primary" : "text-muted-foreground"
          }`}
        >
          {sub}
        </p>
      )}
    </Link>
  );
}
