"use client";

import { Flame } from "lucide-react";

/** The loud one: marks a title you REALLY want to watch (Home > Must Watch). */
export default function MustWatchButton({
  active,
  disabled,
  failed,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  failed: boolean;
  onClick: () => void;
}) {
  return (
    <div>
      <button
        onClick={onClick}
        disabled={disabled}
        aria-pressed={active}
        data-active={active}
        className="must-watch-btn"
      >
        <Flame size={20} className="must-watch-flame" aria-hidden />
        Must Watch
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-center text-xs text-destructive">
          Couldn&apos;t save. Please try again.
        </p>
      )}
    </div>
  );
}
