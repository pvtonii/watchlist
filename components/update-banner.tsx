"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { APP_VERSION } from "@/lib/config";
import { updateApp } from "@/lib/update-app";

const CHECK_EVERY_MS = 5 * 60_000;

/**
 * Shows up at the top of every screen when a newer version is published.
 * Checks on open, when you come back to the app and every few minutes.
 * Tap to update: it never reloads by itself, so it can't interrupt a tap.
 */
export default function UpdateBanner() {
  const [updating, setUpdating] = useState(false);
  const { data: latest } = useQuery<string>({
    queryKey: ["app-version"],
    queryFn: async () => {
      const res = await fetch("/api/version", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return (await res.json()).version;
    },
    staleTime: 10_000,
    refetchInterval: CHECK_EVERY_MS,
  });

  if (!latest || latest === APP_VERSION) return null;

  return (
    <div role="status">
      <button
        onClick={() => {
          setUpdating(true);
          void updateApp();
        }}
        disabled={updating}
        className="mt-3 flex h-11 w-full items-center justify-between gap-2 rounded-xl bg-primary px-3.5 text-sm font-bold text-primary-foreground active:opacity-80"
      >
        <span>New version available</span>
        <span className="flex items-center gap-1.5">
          <RotateCw
            size={16}
            strokeWidth={2.5}
            className={updating ? "motion-safe:animate-spin" : ""}
            aria-hidden
          />
          {updating ? "Updating…" : "Update"}
        </span>
      </button>
    </div>
  );
}
