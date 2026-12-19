import "server-only";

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

type BrevoApiResponse = {
  messageId?: string;
};

function getBrevoConfig() {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Costa Ecommerce";

  if (!apiKey || !senderEmail) {
    throw new Error(
      "Brevo is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL.",
    );
  }

  return { apiKey, senderEmail, senderName };
}

/**
 * Sends a transactional email through Brevo's official API.
 * Keep this module server-only; never expose the API key to the browser.
 */
export async function sendBrevoEmail(
  input: SendBrevoEmailInput,
): Promise<BrevoApiResponse> {
  const config = getBrevoConfig();
  const recipients = Array.isArray(input.to) ? input.to : [input.to];

  if (recipients.length === 0) {
    throw new Error("At least one email recipient is required.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": config.apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        email: config.senderEmail,
        name: config.senderName,
      },
      to: recipients,
      subject: input.subject,
      htmlContent: input.htmlContent,
      ...(input.textContent ? { textContent: input.textContent } : {}),
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.text();
    // Do not include API credentials or request payload in thrown errors.
    throw new Error(
      `Brevo email request failed (${response.status}): ${errorBody.slice(0, 500)}`,
    );
  }

  return (await response.json()) as BrevoApiResponse;
}
