"use client";

import LoadIndicator, { type LoadStatus } from "./load-indicator";
import UpdateBanner from "./update-banner";
import { useSyncExternalStore } from "react";
import { ChevronLeft, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { getServerTrail, getTrail, subscribeTrail } from "@/lib/trail";

export default function Topbar({
  title,
  back = false,
  brand = false,
  loadStatus,
  right,
}: {
  title: string;
  back?: boolean;
  brand?: boolean;
  loadStatus?: LoadStatus;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  const trail = useSyncExternalStore(subscribeTrail, getTrail, getServerTrail);

  /** Leaves every open detail screen, back to the tab you started from. */
  function exitAll() {
    if (trail?.hasRoot) window.history.go(-trail.depth);
    else router.replace("/");
  }

  return (
    <header className="topbar">
      <div className="flex items-center gap-2">
        {back && (
          <button
            onClick={() => router.back()}
            aria-label="Back"
            className="-ml-2 rounded-full p-1.5 active:bg-secondary"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        <h1
          className={
            brand
              ? "text-xl font-extrabold tracking-tight text-primary"
              : back
                ? "line-clamp-3 min-w-0 text-lg leading-tight font-bold"
                : "truncate text-lg font-bold"
          }
        >
          {title}
        </h1>
        {brand && <LoadIndicator status={loadStatus} />}
        {right && <div className="ml-auto">{right}</div>}
        {/* only from the 2nd screen on: before that, Back already does it */}
        {back && trail && trail.depth > 1 && (
          <button
            onClick={exitAll}
            aria-label="Close all and return to where you started"
            className="relative ml-auto shrink-0 rounded-full bg-secondary p-2 after:absolute after:-inset-1 active:opacity-70"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        )}
      </div>
      <UpdateBanner />
    </header>
  );
}
