"use client";

import { Flame } from "lucide-react";

/** The loud one: marks a title you REALLY want to watch (Home > Must Watch). */
export default function MustWatchButton({
  active,
  disabled,
  locked,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  /** Already watched: grayed out, but keeps its place so nothing moves. */
  locked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || locked}
      aria-pressed={active}
      data-active={active}
      data-locked={locked}
      className="action-tile must-watch-btn"
    >
      <Flame size={20} className="must-watch-flame" aria-hidden />
      Must Watch
    </button>
  );
}
