"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clearQueryCache } from "@/lib/query-cache";
import { getSupabase } from "@/lib/supabase/client";
import { hasBrowserSessionCookie } from "@/lib/supabase/session-cookie";

/**
 * Watches the session in the background while the screen is already visible.
 * Session gone → clear the cached data and go to /login. Renders nothing.
 */
export default function AuthGate() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Don't call other supabase.auth methods inside this callback: it can
    // run while the client holds its auth lock.
    const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
      if (session) {
        if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
          // Best effort: keeps the cookie long-lived (app/api/session).
          fetch("/api/session", { method: "POST" }).catch(() => {});
        }
        return;
      }
      // A null session also happens offline, when the token can't be renewed
      // yet. Supabase only deletes the cookie when the session is truly over.
      if (event !== "SIGNED_OUT" && hasBrowserSessionCookie()) return;
      clearQueryCache(queryClient);
      // Full page load, not router.replace: it also drops the screens Next
      // keeps in memory for the account that just left.
      window.location.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return null;
}
