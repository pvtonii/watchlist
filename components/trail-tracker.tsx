"use client";

import { useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { recordScreen } from "@/lib/trail";

/**
 * Keeps lib/trail.ts up to date. Renders nothing.
 * useSearchParams: wrap in <Suspense> so the screens stay static.
 */
export default function TrailTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Changing ?filters rewrites the history entry, so it is recorded again.
  useLayoutEffect(() => {
    recordScreen(pathname);
  }, [pathname, searchParams]);

  return null;
}
