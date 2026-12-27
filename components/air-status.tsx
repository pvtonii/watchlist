import { airStatusColor } from "@/lib/config";

/** A show's TMDB air status as colored text: green still airing, purple ended, red canceled. */
export default function AirStatus({ status }: { status: string }) {
  return (
    <span className="font-semibold" style={{ color: airStatusColor(status) }}>
      {status}
    </span>
  );
}
