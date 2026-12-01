import { authRoute } from "../../../../server/auth/config";
import { loginDestination } from "../../../../server/auth/destination";
import { recordAuth } from "../../../../server/auth/events";
import { startGoogleLogin } from "../../../../server/auth/google";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const next = loginDestination(new URL(request.url).searchParams.get("next"));
  const result = await authRoute(() => startGoogleLogin(next));
  await recordAuth("google_start", result, result.status === 303);
  if (result.status === 303) return result;
  const params = new URLSearchParams({ error: "google", next });
  return new Response(null, { status: 303, headers: { Location: `/login?${params}`, "Cache-Control": "no-store" } });
}
