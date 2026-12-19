# Brevo transactional email setup

Costa sends transactional email through the official Brevo API. The API key is used only on the server and must never use a `NEXT_PUBLIC_` prefix.

## Environment variables

Add these variables to `.env.local` for local development and to the Vercel project environment variables for Preview and Production:

```env
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=Costa Ecommerce
```

- `BREVO_API_KEY`: create an API key in Brevo (not an SMTP key).
- `BREVO_SENDER_EMAIL`: the sender address verified in Brevo.
- `BREVO_SENDER_NAME`: optional display name; defaults to Costa Ecommerce.

## Brevo account checklist

1. Sign in to Brevo.
2. Verify the sender email address or authenticate the sending domain.
3. Create an API key from SMTP & API > API Keys.
4. Add the key and verified sender address to Vercel Preview and Production environments, and to local `.env.local`.
5. Redeploy the relevant Vercel deployments after saving environment variables.

## Implementation

Use `sendBrevoEmail` from `src/lib/email/brevo.ts` in server-side route handlers or server actions only. Do not call it from client components and do not expose the API key to the browser.

Email verification and password-reset flows are separate authentication features; adding the email transport does not by itself create or verify customer accounts.
