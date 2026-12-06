import { Logger } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailService } from "./email.service.js";

const message = { to: "jane@school.test", subject: "Hello", text: "Body" };

const make = (env: Record<string, string>) =>
  new EmailService({ get: (key: string) => env[key] } as never);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("EmailService", () => {
  it("prints instead of sending when no API key is set", async () => {
    const log = vi
      .spyOn(Logger.prototype, "log")
      .mockImplementation(() => undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const service = make({});

    expect(service.mode).toBe("console");
    await expect(service.send(message)).resolves.toBe("CONSOLE");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });

  it("sends through the email service when an API key is set", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, text: async () => "" });
    vi.stubGlobal("fetch", fetchMock);
    const service = make({ RESEND_API_KEY: "key-123" });

    expect(service.mode).toBe("email");
    await expect(service.send(message)).resolves.toBe("EMAIL");

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(options.headers.Authorization).toBe("Bearer key-123");
    expect(JSON.parse(options.body)).toEqual({
      from: "School Fees <onboarding@resend.dev>",
      to: ["jane@school.test"],
      subject: "Hello",
      text: "Body",
    });
  });

  it("redirects everything to the demo address when one is set", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, text: async () => "" });
    vi.stubGlobal("fetch", fetchMock);
    const service = make({
      RESEND_API_KEY: "key-123",
      EMAIL_REDIRECT_TO: "me@example.com",
    });

    await service.send(message);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.to).toEqual(["me@example.com"]);
    expect(body.text).toContain("meant for jane@school.test");
  });

  it("throws when the email service answers with an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => "only your own address is allowed",
      }),
    );
    const service = make({ RESEND_API_KEY: "key-123" });

    await expect(service.send(message)).rejects.toThrow(/403/);
  });
});