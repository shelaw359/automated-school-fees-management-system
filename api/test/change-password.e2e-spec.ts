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

const JANE_NEW = "Jane2026Pass";

describe("changing your own password", () => {
  const change = (body: Record<string, unknown>) => ctx.as.jane.patch("/auth/password").send(body);

  it("needs a signed-in user", async () => {
    await ctx.as.nobody
      .patch("/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: JANE_NEW })
      .expect(401);
  });

  it("refuses a wrong current password, and does not sign the person out", async () => {
    const res = await change({ currentPassword: "NotMyPass1", newPassword: JANE_NEW }).expect(400);

    expect(res.body.message).toBe("Your current password is incorrect");
    await ctx.as.jane.get("/auth/me").expect(200);
    await login(ctx.app, "jane@test.local", PASSWORD).expect(200);
  });

  it("refuses weak new passwords", async () => {
    await change({ currentPassword: PASSWORD, newPassword: "short1" }).expect(400);
    await change({ currentPassword: PASSWORD, newPassword: "onlyletters" }).expect(400);
    await change({ currentPassword: PASSWORD, newPassword: "12345678" }).expect(400);
    await change({ currentPassword: PASSWORD, newPassword: `a1${"x".repeat(80)}` }).expect(400);
    await login(ctx.app, "jane@test.local", PASSWORD).expect(200);
  });

  it("refuses missing fields", async () => {
    await change({ newPassword: JANE_NEW }).expect(400);
    await change({ currentPassword: PASSWORD }).expect(400);
    await change({}).expect(400);
  });

  it("refuses a new password that is the same as the current one", async () => {
    const res = await change({ currentPassword: PASSWORD, newPassword: PASSWORD }).expect(400);
    expect(res.body.message).toMatch(/different/);
  });

  it("changes the password: the old one stops working and the new one works", async () => {
    const res = await change({ currentPassword: PASSWORD, newPassword: JANE_NEW }).expect(200);

    expect(res.body.message).toBe("Your password was changed");
    expect(JSON.stringify(res.body)).not.toContain(JANE_NEW);
    await login(ctx.app, "jane@test.local", PASSWORD).expect(401);
    await login(ctx.app, "jane@test.local", JANE_NEW).expect(200);
  });

  it("keeps the person signed in on the device they used", async () => {
    await ctx.as.jane.get("/auth/me").expect(200);
  });

  it("only ever changes the signed-in person's password, even if another id is sent", async () => {
    const res = await ctx.as.jane
      .patch("/auth/password")
      .send({
        userId: ctx.world.peter.id,
        email: "peter@test.local",
        currentPassword: JANE_NEW,
        newPassword: "Another2026Pass",
      })
      .expect(200);

    expect(res.body.message).toBe("Your password was changed");
    // Peter is untouched. Jane's own password is the one that changed.
    await login(ctx.app, "peter@test.local", PASSWORD).expect(200);
    await login(ctx.app, "jane@test.local", "Another2026Pass").expect(200);
    await login(ctx.app, "jane@test.local", JANE_NEW).expect(401);
  });

  it.each(["bursar", "principal", "admin"] as const)("works for the %s too", async (role) => {
    const email = `${role}@test.local`;
    const next = `${role}-New2026`;

    await ctx.as[role].patch("/auth/password").send({ currentPassword: PASSWORD, newPassword: next }).expect(200);

    await login(ctx.app, email, PASSWORD).expect(401);
    await login(ctx.app, email, next).expect(200);
  });

  it("records every change in the activity log, never the password itself", async () => {
    const res = await ctx.as.admin.get("/audit-logs?limit=100").expect(200);
    const changes = res.body.filter((entry: { action: string }) => entry.action === "PASSWORD_CHANGED");

    expect(changes.length).toBeGreaterThanOrEqual(5);
    expect(changes.map((entry: { user: { fullName: string } }) => entry.user.fullName)).toContain("Jane Kamau");
    expect(JSON.stringify(res.body)).not.toContain("Another2026Pass");
    expect(JSON.stringify(res.body)).not.toContain(JANE_NEW);
  });
});