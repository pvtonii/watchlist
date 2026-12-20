import { NextResponse, type NextRequest } from "next/server";
import { isSessionCookie } from "@/lib/supabase/session-cookie";

/**
 * Next.js 16 proxy (ex-middleware): sends visitors without a session cookie
 * to /login. On purpose it never calls Supabase: renewing an expired token
 * here is what left the app blank for seconds when opened after a while
 * (nothing can paint until the proxy answers). The browser renews and
 * validates the session in the background — see components/auth-gate.tsx.
 * This is only a convenience redirect; the data is protected by RLS.
 */
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.getAll().some((c) => isSessionCookie(c.name));
  if (signedIn) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // App screens only: skip login, auth callback, API routes and static files.
  matcher: ["/((?!_next/|api/|auth/|login|.*\\.).*)"],
};
