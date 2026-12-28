import "server-only";

type TurnstileAction = "login" | "register" | "forgot_password";

type SiteverifyResult = {
  success?: boolean;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
};

export async function verifyTurnstileToken(token: unknown, action: TurnstileAction) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const allowedHostnames = (process.env.TURNSTILE_HOSTNAMES ?? "")
    .split(",").map((hostname) => hostname.trim().toLowerCase()).filter(Boolean);

  if (!secret || allowedHostnames.length === 0 || typeof token !== "string" || !token || token.length > 2048) {
    return false;
  }

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return false;
    const result = await response.json() as SiteverifyResult;
    return result.success === true
      && result.action === action
      && typeof result.hostname === "string"
      && allowedHostnames.includes(result.hostname.toLowerCase());
  } catch (error) {
    console.error("[turnstile] Siteverify request failed.", error instanceof Error ? error.message : "Unknown error");
    return false;
  }
}
