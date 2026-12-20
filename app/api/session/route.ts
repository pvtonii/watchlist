import { cookies } from "next/headers";
import { isSessionCookie } from "@/lib/supabase/session-cookie";

const MAX_AGE_SECONDS = 400 * 24 * 60 * 60; // same as @supabase/ssr's default

/**
 * Re-sends the session cookies from the server, unchanged. Safari can limit
 * cookies written by JavaScript to 7 days, and the browser is now the one
 * renewing the session — without this, a week away could mean signing in
 * again. Not httpOnly because the browser Supabase client reads them.
 */
export async function POST() {
  const cookieStore = await cookies();
  for (const { name, value } of cookieStore.getAll()) {
    if (!isSessionCookie(name)) continue;
    cookieStore.set(name, value, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      maxAge: MAX_AGE_SECONDS,
    });
  }
  return new Response(null, { status: 204 });
}
