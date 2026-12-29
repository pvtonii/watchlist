import { NextRequest } from "next/server";
import { z } from "zod";
import { COLLECTION_PARTS_BATCH, collectionPart } from "@/lib/config";
import { fetchCollection, tmdbFetch } from "@/lib/tmdb";
import type {
  CollectionPartsResponse,
  MovieCollection,
  MovieDetails,
} from "@/lib/tmdb-types";

const idsSchema = z
  .array(z.coerce.number().int().positive())
  .min(1)
  .max(COLLECTION_PARTS_BATCH);

const CACHE_SECONDS = 24 * 60 * 60;

/** `?ids=1,2,3` → each movie's number in its collection (null = no collection). */
export async function GET(request: NextRequest) {
  const parsed = idsSchema.safeParse(
    request.nextUrl.searchParams.get("ids")?.split(",")
  );
  if (!parsed.success) {
    return Response.json({ error: "Bad ?ids=" }, { status: 400 });
  }

  // Movies of the same collection share one request.
  const collections = new Map<number, Promise<MovieCollection>>();
  const parts: CollectionPartsResponse["parts"] = {};
  await Promise.all(
    parsed.data.map(async (id) => {
      try {
        const movie = await tmdbFetch<MovieDetails>(`/movie/${id}`, {}, CACHE_SECONDS);
        const ref = movie.belongs_to_collection;
        if (!ref) {
          parts[id] = null;
          return;
        }
        let collection = collections.get(ref.id);
        if (!collection) {
          collection = fetchCollection(ref.id);
          collections.set(ref.id, collection);
        }
        parts[id] = collectionPart(await collection, id);
      } catch {
        // Left out of the answer: only this movie goes without a badge.
      }
    })
  );
  return Response.json({ parts } satisfies CollectionPartsResponse);
}
