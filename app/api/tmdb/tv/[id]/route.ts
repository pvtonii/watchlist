import { AVAILABILITY_REGION } from "@/lib/config";
import { tmdbFetch, tmdbErrorResponse } from "@/lib/tmdb";
import type { TvDetails } from "@/lib/tmdb-types";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    // Short revalidate: next_episode_to_air feeds the Home screen and
    // should stay fresh.
    const raw = await tmdbFetch<
      TvDetails & { "watch/providers"?: TvDetails["watch_providers"] }
    >(`/tv/${id}`, { append_to_response: "credits,watch/providers" }, 900);
    // Same re-keying as the movie route, but only our region: lists load
    // dozens of shows at once and never use the other countries.
    const { "watch/providers": watchProviders, ...rest } = raw;
    const region = watchProviders?.results?.[AVAILABILITY_REGION];
    const data: TvDetails = {
      ...rest,
      watch_providers: {
        results: region ? { [AVAILABILITY_REGION]: region } : {},
      },
    };
    return Response.json(data);
  } catch (err) {
    return tmdbErrorResponse(err);
  }
}
