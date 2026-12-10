import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import bcrypt from "bcryptjs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { AuthService } from "./auth.service.js";

let oldHash: string;

beforeAll(async () => {
  oldHash = await bcrypt.hash("OldPass123", 4);
});

const activeUser = () => ({
  id: "user-1",
  email: "jane@test.local",
  isActive: true,
  passwordHash: oldHash,
});

function setup(user: unknown) {
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue(user),
      update: vi.fn().mockResolvedValue({}),
    },
  };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  const jwt = { signAsync: vi.fn() };
  const service = new AuthService(prisma as never, jwt as never, audit as never);
  return { service, prisma, audit };
}

describe("AuthService.changePassword", () => {
  it("refuses a wrong current password and changes nothing", async () => {
    const { service, prisma, audit } = setup(activeUser());

    await expect(
      service.changePassword("user-1", { currentPassword: "WrongPass1", newPassword: "NewPass456" }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("refuses a new password that is the same as the current one", async () => {
    const { service, prisma } = setup(activeUser());

    await expect(
      service.changePassword("user-1", { currentPassword: "OldPass123", newPassword: "OldPass123" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("stores the new password hashed, and records the change without the password", async () => {
    const { service, prisma, audit } = setup(activeUser());

    const result = await service.changePassword("user-1", {
      currentPassword: "OldPass123",
      newPassword: "NewPass456",
    });

    expect(result).toEqual({ message: "Your password was changed" });
    expect(prisma.user.update).toHaveBeenCalledTimes(1);

    const saved: string = prisma.user.update.mock.calls[0][0].data.passwordHash;
    expect(saved).not.toContain("NewPass456");
    expect(await bcrypt.compare("NewPass456", saved)).toBe(true);
    expect(await bcrypt.compare("OldPass123", saved)).toBe(false);

    expect(audit.record).toHaveBeenCalledWith({
      userId: "user-1",
      action: "PASSWORD_CHANGED",
      entity: "User",
      entityId: "user-1",
      details: { email: "jane@test.local" },
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("NewPass456");
  });

  it("refuses an account that does not exist or is deactivated", async () => {
    const missing = setup(null);
    await expect(
      missing.service.changePassword("user-1", { currentPassword: "OldPass123", newPassword: "NewPass456" }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const deactivated = setup({ ...activeUser(), isActive: false });
    await expect(
      deactivated.service.changePassword("user-1", { currentPassword: "OldPass123", newPassword: "NewPass456" }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(deactivated.prisma.user.update).not.toHaveBeenCalled();
  });
});