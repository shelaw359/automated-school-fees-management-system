import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export type EmailMessage = { to: string; subject: string; text: string };

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly config: ConfigService) {}

  /** "email" when an API key is configured, otherwise messages are only printed. */
  get mode(): "email" | "console" {
    return this.config.get<string>("RESEND_API_KEY") ? "email" : "console";
  }

  async send(message: EmailMessage): Promise<"EMAIL" | "CONSOLE"> {
    const apiKey = this.config.get<string>("RESEND_API_KEY");

    if (!apiKey) {
      this.logger.log(
        `Email (printed, not sent)\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`,
      );
      return "CONSOLE";
    }

    // Demo mode: send everything to one address you control.
    const redirect = this.config.get<string>("EMAIL_REDIRECT_TO");
    const from =
      this.config.get<string>("EMAIL_FROM") ??
      "School Fees <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [redirect ?? message.to],
        subject: message.subject,
        text: redirect
          ? `(Demo mode: this message was meant for ${message.to})\n\n${message.text}`
          : message.text,
      }),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`Email service error ${response.status}: ${detail}`);
    }
    return "EMAIL";
  }
}