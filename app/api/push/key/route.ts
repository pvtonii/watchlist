import { pushKeys } from "@/lib/push";

/** Public half of the push key pair — the browser needs it to subscribe. */
export async function GET() {
  try {
    const { publicKey } = await pushKeys();
    return Response.json({ publicKey });
  } catch (err) {
    console.error("push key", err);
    return Response.json({ error: "Alerts are unavailable" }, { status: 500 });
  }
}
