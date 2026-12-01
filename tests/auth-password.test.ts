import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/auth/password/route";
import { getCurrentUser, requireAdmin } from "../server/auth/service";
import { adminProfiles } from "../server/db/schema";
import { forumDatabase, hasTestDatabase, jsonRequest, testDb } from "./fixtures/forum";

vi.mock("../server/db/client", async () => ({ db: (await import("./fixtures/forum")).testDb }));
beforeEach(() => {
  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.stubEnv("ADMIN_EMAIL", "admin@sivi.local");
  vi.stubEnv("ADMIN_PASSWORD", "test-password-with-32-characters!");
  delete (globalThis as typeof globalThis & { siviAdminAttempts?: unknown }).siviAdminAttempts;
});
afterEach(() => vi.unstubAllEnvs());
const credentials = { email: "ADMIN@sivi.local", password: "test-password-with-32-characters!" };

describe("Password admin boundary", () => {
  it("rejects foreign origins, missing configuration, malformed input and incorrect credentials", async () => {
    expect((await POST(jsonRequest(credentials, "POST", "https://other.example"))).status).toBe(403);
    expect((await POST(jsonRequest({}))).status).toBe(400);
    expect((await POST(jsonRequest({ ...credentials, password: "wrong" }))).status).toBe(401);
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect((await POST(jsonRequest(credentials))).status).toBe(503);
  });
  it("limits repeated guesses", async () => {
    for (let i = 0; i < 10; i++) {
      expect((await POST(jsonRequest({ ...credentials, password: "wrong" }))).status).toBe(401);
    }
    expect((await POST(jsonRequest(credentials))).status).toBe(429);
  });
});

describe.skipIf(!hasTestDatabase)("Password admin sessions", () => {
  forumDatabase();
  it("provisions a super admin, shares the site session and rotates it on subsequent login", async () => {
    const response = await POST(jsonRequest(credentials));
    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie()[0];
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\//i);
    const request = new Request("http://localhost:3000/admin", { headers: { cookie: cookie.split(";")[0] } });
    const user = await requireAdmin(request);
    expect(user).toMatchObject({ email: "admin@sivi.local", role: "admin" });
    expect(await testDb.select().from(adminProfiles)).toMatchObject([{ userId: user.id, adminLevel: "super_admin" }]);
    expect((await POST(jsonRequest(credentials))).status).toBe(200);
    expect(await getCurrentUser(request)).toBeNull();
  });
});
