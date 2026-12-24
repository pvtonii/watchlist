import {
  STREAMING_SERVICES,
  uniqueProviderNames,
  type StreamingServiceId,
} from "./config";
import type { WatchProviderEntry } from "./tmdb-types";

/** One region of TMDB's watch/providers answer. */
export interface RegionProviders {
  flatrate?: WatchProviderEntry[];
  free?: WatchProviderEntry[];
  ads?: WatchProviderEntry[];
  rent?: WatchProviderEntry[];
  buy?: WatchProviderEntry[];
}

const KINDS = ["flatrate", "free", "ads", "rent", "buy"] as const;

/** Included in a plan or free, as opposed to paying per movie. */
const INCLUDED = ["flatrate", "free", "ads"] as const;

const brandOf = (entry: WatchProviderEntry) =>
  `brand:${uniqueProviderNames([entry])[0].toLowerCase()}`;

/**
 * Where a movie is right now, e.g. ["flatrate:8", "brand:netflix", "rent:2"].
 * Brands catch the same service coming back under a reseller's id.
 */
export function providerKeys(p: RegionProviders): string[] {
  const ids = KINDS.flatMap((kind) =>
    (p[kind] ?? []).map((entry) => `${kind}:${entry.provider_id}`)
  );
  return [...new Set([...ids, ...(p.flatrate ?? []).map(brandOf)])];
}

/**
 * What's new since `seen`, in words, or null. Any subscription counts, yours
 * or not (one month may be worth it), and so does free, rent and buy. Each
 * alerts once per movie. The exception: another subscription getting a movie
 * that one of yours already has is not news.
 */
export function describeNews(
  p: RegionProviders,
  seen: readonly string[],
  mine: readonly StreamingServiceId[]
): string | null {
  const seenKinds = new Set(seen.map((k) => k.split(":")[0]));
  const included = INCLUDED.flatMap((kind) => p[kind] ?? []);
  const wasIncluded = (id: number) =>
    INCLUDED.some((kind) => seen.includes(`${kind}:${id}`));
  const names = (entries: WatchProviderEntry[]) =>
    uniqueProviderNames(entries).slice(0, 2).join(", ");
  const serviceOf = (id: number) =>
    STREAMING_SERVICES.find((s) => (s.providerIds as readonly number[]).includes(id));

  const onMine = STREAMING_SERVICES.filter(
    (s) =>
      mine.includes(s.id) &&
      included.some((e) => serviceOf(e.provider_id)?.id === s.id)
  );
  const newOnMine = onMine.filter((s) => !s.providerIds.some(wasIncluded));
  const newElsewhere = (p.flatrate ?? []).filter((entry) => {
    const ids: readonly number[] = serviceOf(entry.provider_id)?.providerIds ?? [
      entry.provider_id,
    ];
    return !ids.some(wasIncluded) && !seen.includes(brandOf(entry));
  });
  const freeNow = [...(p.free ?? []), ...(p.ads ?? [])];

  const parts: string[] = [];
  if (newOnMine.length > 0) {
    parts.push(`on ${newOnMine.map((s) => s.label).join(", ")}`);
  } else if (onMine.length === 0) {
    if (newElsewhere.length > 0) {
      parts.push(`on ${names(newElsewhere)} (not in your services)`);
    }
    if (freeNow.length > 0 && !seenKinds.has("free") && !seenKinds.has("ads")) {
      parts.push(`free on ${names(freeNow)}`);
    }
  }

  const rent = (p.rent ?? []).length > 0 && !seenKinds.has("rent");
  const buy = (p.buy ?? []).length > 0 && !seenKinds.has("buy");
  if (rent && buy) {
    parts.push(`to rent or buy on ${names([...p.rent!, ...p.buy!])}`);
  } else if (rent) parts.push(`to rent on ${names(p.rent!)}`);
  else if (buy) parts.push(`to buy on ${names(p.buy!)}`);

  return parts.length > 0 ? `Now ${parts.join(" and ")}` : null;
}
