# Cloudflare Turnstile CAPTCHA

Customer authentication forms use Cloudflare Turnstile on the customer login, registration, and forgot-password flows.

## Environment variables

Configure these variables in local `.env.local` and in Vercel for each environment:

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: public widget site key.
- `TURNSTILE_SECRET_KEY`: private server-side secret key. Never expose this with a `NEXT_PUBLIC_` prefix.
- `TURNSTILE_HOSTNAMES`: comma-separated allowed hostnames, without protocol or paths. Example: `localhost,127.0.0.1,shop.example.com`.

The configured hostnames are checked against the hostname returned by Cloudflare Siteverify. The action is also checked per form (`login`, `register`, or `forgot_password`).

## Cloudflare setup

1. Create a Turnstile widget in the Cloudflare dashboard.
2. Add the local hostname and deployed Costa hostnames to the widget's hostname allowlist.
3. Copy its site key and secret key into the environment variables above.
4. For local development, use Cloudflare's published test sitekey and test secret. Do not use test keys in production.
5. Redeploy after changing Vercel environment variables.

## Protected endpoints

- `POST /api/auth/customer/login`
- `POST /api/auth/customer/register`
- `POST /api/auth/customer/forgot-password`

The reset-password endpoint is not protected by the widget because it is reached through a one-time email token; it remains protected by the existing rate limiter and token validation.

## Security behavior

The backend always verifies the token using Cloudflare's Siteverify API before performing the protected action. Missing, expired, reused, invalid, wrong-action, wrong-hostname tokens and Siteverify failures are rejected. Existing Redis rate limits remain enabled; Turnstile complements rather than replaces them.
