import "server-only";
import nodemailer from "nodemailer";

type BrevoRecipient = {
  email: string;
  name?: string;
};

type SendBrevoEmailInput = {
  to: BrevoRecipient | BrevoRecipient[];
  subject: string;
  htmlContent: string;
  textContent?: string;
  replyTo?: BrevoRecipient;
};

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  login: string;
  password: string;
  senderEmail: string;
  senderName: string;
};

function getSmtpConfig(): SmtpConfig {
  const host = process.env.BREVO_SMTP_HOST?.trim() || "smtp-relay.brevo.com";
  const portValue = process.env.BREVO_SMTP_PORT?.trim() || "587";
  const port = Number(portValue);
  const login = process.env.BREVO_SMTP_LOGIN?.trim();
  const password = process.env.BREVO_SMTP_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Costa Ecommerce";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid BREVO_SMTP_PORT. Use 587 or 465.");
  }

  if (!login || !password || !senderEmail) {
    throw new Error(
      "Brevo SMTP is not configured. Set BREVO_SMTP_LOGIN, BREVO_SMTP_KEY, and BREVO_SENDER_EMAIL.",
    );
  }

  return {
    host,
    port,
    secure: port === 465,
    login,
    password,
    senderEmail,
    senderName,
  };
}

/**
 * Sends transactional email through Brevo SMTP.
 * Keep this module server-only; SMTP credentials must never reach the browser.
 */
export async function sendBrevoEmail(input: SendBrevoEmailInput): Promise<{ messageId?: string }> {
  const config = getSmtpConfig();
  const recipients = Array.isArray(input.to) ? input.to : [input.to];

  if (recipients.length === 0) {
    throw new Error("At least one email recipient is required.");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.login,
      pass: config.password,
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });

  try {
    const result = await transporter.sendMail({
      from: { name: config.senderName, address: config.senderEmail },
      to: recipients.map(({ email, name }) => (name ? { name, address: email } : email)),
      subject: input.subject,
      html: input.htmlContent,
      ...(input.textContent ? { text: input.textContent } : {}),
      ...(input.replyTo
        ? {
            replyTo: input.replyTo.name
              ? { name: input.replyTo.name, address: input.replyTo.email }
              : input.replyTo.email,
          }
        : {}),
    });

    return { messageId: result.messageId };
  } catch (error) {
    // Avoid exposing SMTP credentials or message content in application logs.
    const message = error instanceof Error ? error.message : "Unknown SMTP error";
    throw new Error(`Brevo SMTP email failed: ${message.slice(0, 300)}`);
  } finally {
    transporter.close();
  }
}
