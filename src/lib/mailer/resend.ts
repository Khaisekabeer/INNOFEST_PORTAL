import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
const fromEmail = process.env.FROM_EMAIL;

export async function sendEmail(to: string, subject: string, text: string, attachments?: { filename: string; content: Buffer; contentType: string }[]) {
  if (!apiKey || !fromEmail) {
    throw new Error("Email not configured: set RESEND_API_KEY and FROM_EMAIL");
  }
  const resend = new Resend(apiKey);
  await resend.emails.send({
    from: fromEmail!,
    to,
    subject,
    text,
    attachments,
  });
}
