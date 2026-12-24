"use client";

import { Check, MonitorPlay } from "lucide-react";
import { STREAMING_SERVICES } from "@/lib/config";
import { useSetStreamingServices, useStreamingServices } from "@/lib/hooks";

/** Profile: which streaming services you have. */
export default function StreamingServices() {
  const { data: mine, isPending, isError } = useStreamingServices();
  const save = useSetStreamingServices();

  return (
    <section className="rounded-xl bg-card p-4">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <MonitorPlay size={16} />
        <h2 className="text-[11px] font-bold uppercase tracking-wide">
          My Streaming Services
        </h2>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {STREAMING_SERVICES.map(({ id, label }) => {
          const on = mine?.includes(id) ?? false;
          return (
            <button
              key={id}
              aria-pressed={on}
              disabled={isPending || isError}
              onClick={() =>
                mine &&
                save.mutate(on ? mine.filter((s) => s !== id) : [...mine, id])
              }
              className={`flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors disabled:opacity-60 ${
                on ? "bg-primary text-primary-foreground" : "bg-secondary"
              }`}
            >
              {on && <Check size={14} strokeWidth={3} />}
              {label}
            </button>
          );
        })}
      </div>
      {(isError || save.isError) && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {isError ? "Couldn't load your services." : "Couldn't save. Please try again."}
        </p>
      )}
    </section>
  );
}
