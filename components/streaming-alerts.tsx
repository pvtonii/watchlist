"use client";

import { BellRing } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  alertsStatus,
  disableAlerts,
  enableAlerts,
  sendTestAlert,
} from "@/lib/push-client";

const HELP = {
  unsupported: "This browser doesn't support notifications.",
  "needs-install":
    "Add WatchList to your Home Screen and open it from there to turn on alerts.",
  blocked:
    "Notifications are blocked. Turn them on in Settings > Notifications > WatchList.",
  off: "Get a notification when a movie on your list can be watched at home: on any streaming service, free, to rent or to buy.",
  on: "On for this device. We check once a day.",
} as const;

/** Profile: turn notifications on/off for this device. */
export default function StreamingAlerts() {
  const queryClient = useQueryClient();
  const { data: status, isError } = useQuery({
    queryKey: ["alerts-status"],
    queryFn: alertsStatus,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["alerts-status"] });

  const test = useMutation({ mutationFn: sendTestAlert });
  const enable = useMutation({ mutationFn: enableAlerts, onSettled: refresh });
  const disable = useMutation({ mutationFn: disableAlerts, onSettled: refresh });
  const busy = enable.isPending || disable.isPending || test.isPending;

  const problem = isError
    ? "Couldn't check your alerts."
    : enable.isError || disable.isError
      ? "Couldn't change your alerts. Please try again."
      : test.isError
        ? "The test alert didn't go through. Please try again."
        : null;

  return (
    <section className="rounded-xl bg-card p-4">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <BellRing size={16} />
        <h2 className="text-[11px] font-bold uppercase tracking-wide">
          Streaming Alerts
        </h2>
      </div>
      {status && <p className="mt-2 text-sm">{HELP[status]}</p>}
      {status === "off" && (
        <Button
          className="mt-3 h-11 w-full font-bold"
          disabled={busy}
          onClick={() => enable.mutate()}
        >
          Turn On Alerts
        </Button>
      )}
      {status === "on" && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            className="h-11"
            disabled={busy}
            onClick={() => test.mutate()}
          >
            {test.isSuccess ? "Test Sent" : "Send Test"}
          </Button>
          <Button
            variant="secondary"
            className="h-11"
            disabled={busy}
            onClick={() => disable.mutate()}
          >
            Turn Off
          </Button>
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {problem}
        </p>
      )}
    </section>
  );
}
