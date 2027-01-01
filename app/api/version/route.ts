import { APP_VERSION } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Version currently published; open apps compare it with their own. */
export function GET() {
  return Response.json(
    { version: APP_VERSION },
    { headers: { "Cache-Control": "no-store" } }
  );
}
