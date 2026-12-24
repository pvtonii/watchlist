import { generateVAPIDKeys, sendNotification } from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

/** Contact shown to Apple/Google by the push protocol. */
const VAPID_SUBJECT = "https://watchlist-three-alpha.vercel.app";

/** Real push services only: endpoints come from the browser, so never let
 * one make our server call an arbitrary address. */
const PUSH_HOSTS = [
  "push.apple.com",
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];

export interface PushRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** The server's key pair, created the first time anyone needs it. */
export async function pushKeys() {
  const db = createAdminClient();
  const read = () =>
    db.from("push_config").select("public_key, private_key").maybeSingle();

  let { data, error } = await read();
  if (error) throw error;
  if (!data) {
    const keys = generateVAPIDKeys();
    // ignoreDuplicates + re-read: if two requests race, both use the winner.
    const { error: insertError } = await db.from("push_config").upsert(
      { id: 1, public_key: keys.publicKey, private_key: keys.privateKey },
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (insertError) throw insertError;
    ({ data, error } = await read());
    if (error) throw error;
  }
  if (!data) throw new Error("Push keys are missing");
  return { publicKey: data.public_key, privateKey: data.private_key };
}

function isPushHost(endpoint: string): boolean {
  try {
    const { protocol, hostname } = new URL(endpoint);
    return (
      protocol === "https:" &&
      PUSH_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`))
    );
  } catch {
    return false;
  }
}

/** Returns whether it was delivered. Forgets devices that no longer exist. */
export async function sendPush(
  row: PushRow,
  message: PushMessage,
  keys: { publicKey: string; privateKey: string }
): Promise<boolean> {
  if (!isPushHost(row.endpoint)) return false;
  try {
    await sendNotification(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify(message),
      { vapidDetails: { subject: VAPID_SUBJECT, ...keys }, timeout: 10_000 }
    );
    return true;
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await createAdminClient()
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", row.endpoint);
    } else {
      console.error("push failed", status ?? err);
    }
    return false;
  }
}
