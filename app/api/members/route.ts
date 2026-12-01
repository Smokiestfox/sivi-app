import { and, asc, eq, ilike } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { universities, users } from "@/server/db/schema";

export async function GET(request: Request) {
  const user = await getCurrentUser(request);
  if (user?.role !== "student" || !user.isVerified) return new Response(null, { status: 403 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 80) return Response.json([]);
  const pattern = "%" + query.replace(/[\\%_]/g, "\\$&") + "%";
  const matches = await db.select({ id: users.id, name: users.name, university: universities.name })
    .from(users).innerJoin(universities, eq(universities.id, users.universityId))
    .where(and(eq(users.role, "student"), eq(users.isVerified, true), ilike(users.name, pattern)))
    .orderBy(asc(users.name), asc(users.id)).limit(10);
  return Response.json(matches, { headers: { "Cache-Control": "private, no-store" } });
}
