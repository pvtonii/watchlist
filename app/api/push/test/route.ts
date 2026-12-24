import { z } from "zod";
import { pushKeys, sendPush } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const bodySchema = z.object({ endpoint: z.string().max(2000) });

/** Sends a sample alert to one of the signed-in user's own devices. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });

  // User's own client: RLS only returns devices that belong to them.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("endpoint", parsed.data.endpoint)
    .maybeSingle();
  if (error || !data) return Response.json({ error: "Not found" }, { status: 404 });

  try {
    const sent = await sendPush(
      data,
      {
        title: "Streaming alerts are on 🍿",
        body: "We'll tell you when a movie on your list is ready to watch at home.",
        url: "/?tab=must",
        tag: "alerts-test",
      },
      await pushKeys()
    );
    return Response.json({ sent }, { status: sent ? 200 : 502 });
  } catch (err) {
    console.error("push test", err);
    return Response.json({ sent: false }, { status: 500 });
  }
}
