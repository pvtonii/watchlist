import { Bookmark, Check, Pause, Play } from "lucide-react";
import { STATUS_LABELS, type LibraryStatus } from "@/lib/config";

/** Yellow circle = Want to Watch or done; dark circle = Watching or Stopped. */
const STYLES = {
  watchlist: { Icon: Bookmark, className: "bg-primary text-primary-foreground" },
  watching: { Icon: Play, className: "bg-background/90 text-primary" },
  completed: { Icon: Check, className: "bg-primary text-primary-foreground" },
  dropped: { Icon: Pause, className: "bg-background/90 text-muted-foreground" },
} as const;

/** Round icon on a poster's top-right corner. The poster must be `relative`. */
export default function StatusBadge({ status }: { status: LibraryStatus }) {
  const { Icon, className } = STYLES[status];
  const done = status === "completed";
  return (
    <div
      role="img"
      aria-label={STATUS_LABELS[status]}
      title={STATUS_LABELS[status]}
      className={`absolute top-1.5 right-1.5 rounded-full p-[5px] shadow ${className}`}
    >
      <Icon
        size={12}
        strokeWidth={done ? 3 : 2.5}
        fill={done ? "none" : "currentColor"}
        aria-hidden
      />
    </div>
  );
}
