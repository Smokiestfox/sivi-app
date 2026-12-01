import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "../db/client";
import { adminProfiles, sessions, users } from "../db/schema";
import { ForumError } from "../forum/errors";
import { readJson } from "../forum/mutation";
import { authOrigin } from "./config";
import { sessionCookie } from "./service";

const digest = (value: string) => createHash("sha256").update(value).digest();
// Bound guesses across the single configured admin account, regardless of client IP.
const throttle = globalThis as typeof globalThis & { siviAdminAttempts?: { count: number; until: number } };

export async function passwordLogin(request: Request) {
  const origin = authOrigin();
  if (request.headers.get("origin") !== origin) throw new ForumError("FORBIDDEN", "Nguồn yêu cầu không hợp lệ.");
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 16) {
    throw new ForumError("SERVICE_UNAVAILABLE", "Đăng nhập quản trị chưa được cấu hình.");
  }
  const body = await readJson(request);
  if (!body || typeof body !== "object" || !("email" in body) || !("password" in body) ||
      typeof body.email !== "string" || typeof body.password !== "string") {
    throw new ForumError("VALIDATION_ERROR", "Vui lòng nhập email và mật khẩu.");
  }
  if (!throttle.siviAdminAttempts || throttle.siviAdminAttempts.until <= Date.now()) {
    throttle.siviAdminAttempts = { count: 0, until: Date.now() + 15 * 60_000 };
  }
  if (throttle.siviAdminAttempts.count >= 10) {
    return Response.json({ error: { code: "RATE_LIMITED", message: "Thử quá nhiều lần. Vui lòng thử lại sau 15 phút." } },
      { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
  }
  const emailMatches = timingSafeEqual(digest(body.email.trim().toLowerCase()), digest(email));
  const passwordMatches = timingSafeEqual(digest(body.password), digest(password));
  if (!emailMatches || !passwordMatches) {
    throttle.siviAdminAttempts.count++;
    throw new ForumError("UNAUTHENTICATED", "Email hoặc mật khẩu không đúng.");
  }
  const token = randomBytes(32).toString("base64url");
  const cookie = sessionCookie(origin);
  await db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({
      googleId: "sivi-env-admin", email, name: "SiVi Admin", role: "admin",
    }).onConflictDoUpdate({ target: users.googleId, set: { email, role: "admin", updatedAt: new Date() } })
      .returning({ id: users.id });
    await tx.insert(adminProfiles).values({ userId: user.id, adminLevel: "super_admin" })
      .onConflictDoUpdate({ target: adminProfiles.userId, set: { adminLevel: "super_admin", updatedAt: new Date() } });
    // Rotate this admin's sessions whenever credentials are used successfully.
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    await tx.insert(sessions).values({
      tokenHash: digest(token).toString("hex"), userId: user.id,
      expiresAt: new Date(Date.now() + cookie.maxAge * 1000),
    });
  });
  throttle.siviAdminAttempts.count = 0;
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set({ ...cookie, value: token });
  return response;
}
