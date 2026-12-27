"use client";

import Image from "next/image";
import { Film } from "lucide-react";
import ImageLightbox from "@/components/image-lightbox";
import { tmdbOriginal, tmdbPoster } from "@/lib/config";

/** Poster + info. The title itself lives in the Topbar; here it is only alt text. */
export default function DetailHeader({
  title,
  posterPath,
  lines,
  children,
}: {
  title: string;
  posterPath: string | null;
  lines: React.ReactNode[];
  /** Badge and main action, shown beside the poster. */
  children?: React.ReactNode;
}) {
  const poster = tmdbPoster(posterPath);
  return (
    <div className="flex gap-4">
      <ImageLightbox
        src={tmdbOriginal(posterPath)}
        alt={title}
        className="relative aspect-[2/3] w-28 shrink-0 self-start overflow-hidden rounded-xl bg-secondary"
      >
        {poster ? (
          <Image
            src={poster}
            alt={title}
            fill
            sizes="112px"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Film size={28} />
          </div>
        )}
      </ImageLightbox>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        <div className="flex flex-col gap-1">
          {lines.filter(Boolean).map((line, i) => (
            <p key={i} className="text-sm text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
