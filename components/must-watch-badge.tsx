import { Flame } from "lucide-react";

/** Round flame on a poster's top-left corner. The poster must be `relative`. */
export default function MustWatchBadge() {
  return (
    <div
      role="img"
      aria-label="Must Watch"
      title="Must Watch"
      className="must-watch-tab absolute left-1.5 top-1.5 rounded-full p-1 shadow"
    >
      <Flame size={12} strokeWidth={2.5} fill="currentColor" aria-hidden />
    </div>
  );
}
