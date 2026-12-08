import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PASSWORD, login, startWorld } from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startWorld();
});

afterAll(async () => {
  await ctx.app.close();
});

describe("authentication", () => {
  it("signs in with the right password and returns a token and the user", async () => {
    const res = await login(ctx.app, "bursar@test.local").expect(200);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: "bursar@test.local", role: "BURSAR" });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("ignores the letter case of the email", async () => {
    await login(ctx.app, "BURSAR@TEST.LOCAL").expect(200);
  });

  it("refuses a wrong password and an unknown email with the same message", async () => {
    const wrongPassword = await login(ctx.app, "bursar@test.local", "not-the-password").expect(401);
    const unknownEmail = await login(ctx.app, "nobody@test.local", PASSWORD).expect(401);

    expect(wrongPassword.body.message).toBe("Invalid email or password");
    expect(unknownEmail.body.message).toBe("Invalid email or password");
  });

  it("refuses a badly formed email", async () => {
    await login(ctx.app, "not-an-email").expect(400);
  });

  it("needs a token to see who is signed in, and a valid one", async () => {
    await ctx.as.nobody.get("/auth/me").expect(401);
    await ctx.withToken(`${ctx.tokens.bursar}tampered`).get("/auth/me").expect(401);

    const res = await ctx.as.bursar.get("/auth/me").expect(200);
    expect(res.body).toMatchObject({ email: "bursar@test.local", role: "BURSAR" });
  });

  it("keeps the health check public", async () => {
    await ctx.as.nobody.get("/health").expect(200);
  });

  it("stops a deactivated account at once, even with a token it already holds", async () => {
    await ctx.as.peter.get("/auth/me").expect(200);

    await ctx.prisma.user.update({ where: { id: ctx.world.peter.id }, data: { isActive: false } });
    await ctx.as.peter.get("/auth/me").expect(401);
    await login(ctx.app, "peter@test.local").expect(401);

    await ctx.prisma.user.update({ where: { id: ctx.world.peter.id }, data: { isActive: true } });
    await login(ctx.app, "peter@test.local").expect(200);
  });
});

type Who = "admin" | "principal" | "bursar" | "jane" | "nobody";

const ANY_ID = "00000000-0000-4000-8000-000000000000";

// Every row is one rule: this person calling this route gets this answer.
const matrix: { who: Who; method: "get" | "post"; path: string; expected: number }[] = [
  { who: "admin", method: "get", path: "/users", expected: 200 },
  { who: "bursar", method: "get", path: "/users", expected: 403 },
  { who: "principal", method: "get", path: "/users", expected: 403 },
  { who: "jane", method: "get", path: "/users", expected: 403 },

  { who: "admin", method: "get", path: "/audit-logs", expected: 200 },
  { who: "bursar", method: "get", path: "/audit-logs", expected: 403 },
  { who: "principal", method: "get", path: "/audit-logs", expected: 403 },

  { who: "bursar", method: "get", path: "/parents", expected: 200 },
  { who: "admin", method: "get", path: "/parents", expected: 200 },
  { who: "principal", method: "get", path: "/parents", expected: 403 },
  { who: "jane", method: "get", path: "/parents", expected: 403 },

  { who: "bursar", method: "get", path: "/students", expected: 200 },
  { who: "principal", method: "get", path: "/students", expected: 200 },
  { who: "jane", method: "get", path: "/students", expected: 403 },
  { who: "nobody", method: "get", path: "/students", expected: 401 },
  { who: "principal", method: "post", path: "/students", expected: 403 },
  { who: "jane", method: "post", path: "/students", expected: 403 },

  { who: "principal", method: "get", path: "/payments", expected: 200 },
  { who: "jane", method: "get", path: "/payments", expected: 403 },
  { who: "principal", method: "post", path: "/payments", expected: 403 },
  { who: "jane", method: "post", path: "/payments", expected: 403 },
  { who: "principal", method: "post", path: `/payments/${ANY_ID}/verify`, expected: 403 },
  { who: "jane", method: "post", path: `/payments/${ANY_ID}/verify`, expected: 403 },
  { who: "principal", method: "post", path: `/payments/${ANY_ID}/reject`, expected: 403 },

  { who: "principal", method: "get", path: "/fee-structures", expected: 200 },
  { who: "jane", method: "get", path: "/fee-structures", expected: 403 },
  { who: "principal", method: "post", path: "/fee-structures", expected: 403 },
  { who: "jane", method: "post", path: "/fee-structures", expected: 403 },

  { who: "principal", method: "get", path: "/invoices", expected: 200 },
  { who: "jane", method: "get", path: "/invoices", expected: 403 },
  { who: "principal", method: "post", path: "/invoices/generate", expected: 403 },
  { who: "jane", method: "post", path: "/invoices/generate", expected: 403 },

  { who: "bursar", method: "post", path: "/academic-years", expected: 403 },
  { who: "bursar", method: "post", path: "/streams", expected: 403 },
  { who: "jane", method: "get", path: "/streams", expected: 200 },

  { who: "principal", method: "get", path: "/reports/summary?termId=" + ANY_ID, expected: 404 },
  { who: "jane", method: "get", path: "/reports/summary?termId=" + ANY_ID, expected: 403 },

  { who: "principal", method: "get", path: "/reminders/preview", expected: 200 },
  { who: "jane", method: "get", path: "/reminders/preview", expected: 403 },
  { who: "principal", method: "post", path: "/reminders/run", expected: 403 },
  { who: "jane", method: "post", path: "/reminders/run", expected: 403 },

  { who: "jane", method: "get", path: "/my/children", expected: 200 },
  { who: "bursar", method: "get", path: "/my/children", expected: 403 },
  { who: "admin", method: "get", path: "/my/children", expected: 403 },
  { who: "principal", method: "get", path: "/my/children", expected: 403 },
  { who: "nobody", method: "get", path: "/my/children", expected: 401 },
  { who: "bursar", method: "get", path: "/my/summary", expected: 403 },
  { who: "bursar", method: "get", path: "/my/reminders", expected: 403 },
];

describe("who may call what", () => {
  it.each(matrix)("$who $method $path answers $expected", async ({ who, method, path, expected }) => {
    const api = ctx.as[who];
    const res = await (method === "get" ? api.get(path) : api.post(path).send({}));
    expect(res.status).toBe(expected);
  });
});