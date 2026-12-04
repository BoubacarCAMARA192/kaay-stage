import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

export type EmailPayload = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

let resend: Resend | null = null;

function getResend(): Resend | null {
  if (!env.resendApiKey) return null;
  if (!resend) resend = new Resend(env.resendApiKey);
  return resend;
}

export async function sendEmail(payload: EmailPayload): Promise<void> {
  const client = getResend();
  if (!client) {
    console.info("[email] No RESEND_API_KEY set; not sending.", {
      to: payload.to,
      subject: payload.subject,
      text: payload.text ?? stripHtml(payload.html),
    });
    return;
  }

  try {
    await client.emails.send({
      from: env.emailFrom,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text ?? stripHtml(payload.html),
    });
  } catch (error) {
    console.error("[email] Failed to send email", error);
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
