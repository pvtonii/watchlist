"use client";

import { use, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Check, User } from "lucide-react";
import ImageLightbox from "@/components/image-lightbox";
import PosterCard from "@/components/poster-card";
import Topbar from "@/components/topbar";
import { Skeleton } from "@/components/ui/skeleton";
import { isMustWatch, tmdbOriginal, tmdbPoster } from "@/lib/config";
import { fmtLifespan } from "@/lib/format";
import { useLibrary, useTmdb } from "@/lib/hooks";
import {
  itemDate,
  itemTitle,
  itemYear,
  type MediaType,
  type PersonDetails,
} from "@/lib/tmdb-types";

const PAGE_SIZE = 30;
const LONG_BIO = 160;
const TABS: { type: MediaType; label: string }[] = [
  { type: "movie", label: "Movies" },
  { type: "tv", label: "TV Shows" },
];

/** Actor page: photo, bio and what they acted in. */
export default function PersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: person, isLoading, error } = useTmdb<PersonDetails>(`/person/${id}`);
  const { data: library } = useLibrary();
  const [bioOpen, setBioOpen] = useState(false);

  // In the URL so opening a title and coming back keeps the list as it was.
  const newest = searchParams.get("sort") === "new";
  const shown = Math.max(Number(searchParams.get("show")) || 0, PAGE_SIZE);
  const tabParam = searchParams.get("tab");

  function setParams(changes: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const saved = useMemo(
    () => new Map((library ?? []).map((i) => [`${i.media_type}-${i.tmdb_id}`, i])),
    [library]
  );
  const credits = person?.credits ?? [];
  const count = (type: MediaType) =>
    credits.filter((c) => c.media_type === type).length;
  const inList = credits.filter((c) => saved.has(`${c.media_type}-${c.id}`)).length;
  const tab: MediaType =
    tabParam === "tv" || tabParam === "movie"
      ? tabParam
      : count("movie") === 0 && count("tv") > 0
        ? "tv"
        : "movie";

  const list = credits.filter((c) => c.media_type === tab);
  if (newest) {
    // No date = only announced, so it goes first.
    list.sort((a, b) =>
      (itemDate(b) || "9999").localeCompare(itemDate(a) || "9999")
    );
  }

  const photo = tmdbPoster(person?.profile_path ?? null);
  const lifespan = person && fmtLifespan(person.birthday, person.deathday);

  return (
    <>
      <Topbar title={person?.name ?? ""} back />
      <main className="content flex flex-col gap-5 pt-2">
        {isLoading && <Skeleton className="h-44 w-full" />}
        {error && (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        )}

        {person && (
          <>
            <div className="flex items-center gap-4">
              <ImageLightbox
                src={tmdbOriginal(person.profile_path)}
                alt={person.name}
                className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl bg-secondary"
              >
                {photo ? (
                  <Image
                    src={photo}
                    alt={person.name}
                    fill
                    sizes="112px"
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="flex aspect-[2/3] w-28 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <User size={32} />
                  </div>
                )}
              </ImageLightbox>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-muted-foreground">
                {person.known_for_department && (
                  <p className="font-bold text-foreground">
                    {person.known_for_department === "Acting"
                      ? "Actor"
                      : person.known_for_department}
                  </p>
                )}
                {lifespan && <p>{lifespan}</p>}
                {person.place_of_birth && <p>{person.place_of_birth}</p>}
                {inList > 0 && (
                  <span className="mt-2 flex items-center gap-1 self-start rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
                    <Check size={12} strokeWidth={3} /> {inList} in your list
                  </span>
                )}
              </div>
            </div>

            {person.biography && (
              <div>
                <p
                  className={`text-sm leading-relaxed whitespace-pre-line text-muted-foreground ${
                    bioOpen ? "" : "line-clamp-3"
                  }`}
                >
                  {person.biography}
                </p>
                {person.biography.length > LONG_BIO && (
                  <button
                    onClick={() => setBioOpen((open) => !open)}
                    aria-expanded={bioOpen}
                    className="py-1.5 text-[13px] font-bold text-primary"
                  >
                    {bioOpen ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {TABS.map(({ type, label }) => (
                <button
                  key={type}
                  onClick={() => setParams({ tab: type, show: null })}
                  aria-pressed={tab === type}
                  className={`h-11 rounded-full text-sm font-bold transition-colors ${
                    tab === type ? "bg-primary text-primary-foreground" : "bg-secondary"
                  }`}
                >
                  {label} <span className="font-semibold">{count(type)}</span>
                </button>
              ))}
            </div>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {TABS.find((t) => t.type === tab)?.label}
                </h2>
                {list.length > 1 && (
                  <button
                    onClick={() => setParams({ sort: newest ? null : "new" })}
                    className="flex items-center gap-1 py-2 text-[13px] font-semibold text-muted-foreground"
                  >
                    {newest ? "Newest first" : "Most popular"}
                    <ArrowUpDown size={13} aria-hidden />
                  </button>
                )}
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing here.</p>
              ) : (
                <div className="grid grid-cols-3 gap-x-3 gap-y-5">
                  {list.slice(0, shown).map((c) => {
                    const item = saved.get(`${c.media_type}-${c.id}`);
                    return (
                      <PosterCard
                        key={`${c.media_type}-${c.id}`}
                        id={c.id}
                        mediaType={c.media_type}
                        title={itemTitle(c)}
                        posterPath={c.poster_path}
                        sub={[itemYear(c) || "TBA", c.character]
                          .filter(Boolean)
                          .join(" · ")}
                        inLibrary={Boolean(item)}
                        mustWatch={isMustWatch(item)}
                        rating={c.vote_average}
                      />
                    );
                  })}
                </div>
              )}
              {list.length > shown && (
                <button
                  onClick={() => setParams({ show: String(shown + PAGE_SIZE) })}
                  className="mt-5 h-11 w-full rounded-xl bg-secondary text-sm font-bold"
                >
                  Show more
                </button>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
