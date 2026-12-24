import { getSupabase } from "@/lib/supabase/client";

/** Browser side of streaming alerts. */
export const PUSH_SW = "/push-sw.js";

export type AlertsStatus = "unsupported" | "needs-install" | "blocked" | "off" | "on";

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function alertsStatus(): Promise<AlertsStatus> {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    // On iPhone, notifications only exist inside the Home Screen app.
    return /iPhone|iPad/.test(navigator.userAgent) ? "needs-install" : "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  const sub = await currentSubscription();
  if (!sub || Notification.permission !== "granted") return "off";
  // The server may have forgotten this device.
  const { data, error } = await getSupabase()
    .from("push_subscriptions")
    .select("endpoint")
    .eq("endpoint", sub.endpoint)
    .maybeSingle();
  if (error) throw error;
  return data ? "on" : "off";
}

/** Must be called straight from a tap: iOS only asks for permission then. */
export async function enableAlerts(): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return;

  const { data: userData } = await getSupabase().auth.getUser();
  if (!userData.user) throw new Error("Not signed in");
  const res = await fetch("/api/push/key");
  if (!res.ok) throw new Error("Alerts are unavailable");
  const { publicKey } = (await res.json()) as { publicKey: string };

  await navigator.serviceWorker.register(PUSH_SW, { scope: "/" });
  const reg = await navigator.serviceWorker.ready;
  // Start clean: a leftover may belong to another account on this device.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  const { keys } = sub.toJSON();
  const { error } = await getSupabase().from("push_subscriptions").insert({
    endpoint: sub.endpoint,
    user_id: userData.user.id,
    p256dh: keys!.p256dh,
    auth: keys!.auth,
  });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
}

export async function sendTestAlert(): Promise<void> {
  const sub = await currentSubscription();
  const res = await fetch("/api/push/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ endpoint: sub?.endpoint }),
  });
  if (!res.ok) throw new Error("Test alert failed");
}

export async function disableAlerts(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const sub = await currentSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await getSupabase().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
}
