import { tmdbFetch, tmdbErrorResponse } from "@/lib/tmdb";
import type { PersonCredit, PersonDetails } from "@/lib/tmdb-types";

type RawCredit = PersonCredit & { adult?: boolean; genre_ids?: number[] };
type RawPerson = Omit<PersonDetails, "credits"> & {
  combined_credits?: { cast: RawCredit[] };
};

/** News, reality and talk shows: guest spots, not acting. */
const NON_ACTING_GENRES = [10763, 10764, 10767];
const DOCUMENTARY = 99;
const AS_SELF = /^(self|himself|herself|themself|themselves)\b/i;

function isActingRole(c: RawCredit): boolean {
  const genres = c.genre_ids ?? [];
  if (genres.some((g) => NON_ACTING_GENRES.includes(g))) return false;
  if (!c.character) return !genres.includes(DOCUMENTARY);
  return !AS_SELF.test(c.character);
}

/** Actor page: bio + every movie/show they acted in, best known first. */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const raw = await tmdbFetch<RawPerson>(`/person/${id}`, {
      append_to_response: "combined_credits",
    });
    const all = (raw.combined_credits?.cast ?? []).filter((c) => !c.adult);
    const acting = all.filter(isActingRole);
    // Hosts and the like only appear as themselves: better that than nothing.
    const sorted = (acting.length > 0 ? acting : all).sort(
      (a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)
    );
    // TMDB repeats a title once per character.
    const credits = new Map<string, PersonCredit>();
    for (const c of sorted) {
      const key = `${c.media_type}-${c.id}`;
      if (credits.has(key)) continue;
      credits.set(key, {
        id: c.id,
        media_type: c.media_type,
        title: c.title,
        name: c.name,
        poster_path: c.poster_path,
        release_date: c.release_date,
        first_air_date: c.first_air_date,
        vote_average: c.vote_average,
        character: c.character,
      });
    }
    return Response.json({
      id: raw.id,
      name: raw.name,
      biography: raw.biography,
      birthday: raw.birthday,
      deathday: raw.deathday,
      place_of_birth: raw.place_of_birth,
      profile_path: raw.profile_path,
      known_for_department: raw.known_for_department,
      credits: [...credits.values()],
    } satisfies PersonDetails);
  } catch (err) {
    return tmdbErrorResponse(err);
  }
}
