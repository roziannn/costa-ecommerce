#!/usr/bin/env node

/**
 * Turnstile Siteverify integration tests.
 *
 * This script calls Cloudflare Siteverify directly. It does NOT call Costa's
 * login/register/forgot-password endpoints, so it cannot create accounts,
 * authenticate users, or send password-reset emails.
 *
 * Provide fresh tokens captured from the corresponding local test widget:
 *   TURNSTILE_TEST_TOKEN_LOGIN
 *   TURNSTILE_TEST_TOKEN_REGISTER
 *   TURNSTILE_TEST_TOKEN_FORGOT
 *
 * Optional:
 *   TURNSTILE_TEST_TOKEN_EXPIRED (an expired token, if available)
 *
 * Run:
 *   node scripts/test-turnstile-siteverify.mjs
 *
 * Important: every successful or failed Siteverify attempt consumes the
 * token. Supply fresh tokens for each run.
 */

import { config } from "dotenv";

config({ path: ".env.local" });
config();

const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
const allowedHostnames = (process.env.TURNSTILE_HOSTNAMES || "")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

const tokens = {
  login: process.env.TURNSTILE_TEST_TOKEN_LOGIN?.trim(),
  register: process.env.TURNSTILE_TEST_TOKEN_REGISTER?.trim(),
  forgot: process.env.TURNSTILE_TEST_TOKEN_FORGOT?.trim(),
  expired: process.env.TURNSTILE_TEST_TOKEN_EXPIRED?.trim(),
  actionMismatch: process.env.TURNSTILE_TEST_TOKEN_ACTION_MISMATCH?.trim(),
  replay: process.env.TURNSTILE_TEST_TOKEN_REPLAY?.trim(),
};

if (!secret) {
  console.error("ERROR: TURNSTILE_SECRET_KEY belum diatur di .env.local.");
  process.exit(1);
}

if (allowedHostnames.length === 0) {
  console.error("ERROR: TURNSTILE_HOSTNAMES belum diatur di .env.local.");
  process.exit(1);
}

const results = [];

async function siteverify(token) {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, response: token }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Cloudflare Siteverify HTTP ${response.status}`);
  }

  return response.json();
}

function record(name, passed, detail) {
  results.push({ name, passed });
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function run() {
  console.log("Costa Turnstile Siteverify tests\n");

  // Invalid token must be rejected by Cloudflare.
  try {
    const result = await siteverify("this-is-not-a-real-turnstile-token");
    record(
      "Fake token is rejected",
      result.success === false,
      result["error-codes"]?.join(", ") || "Siteverify returned success=false",
    );
  } catch (error) {
    record("Fake token is rejected", false, error.message);
  }

  // Each action token is verified exactly once.
  const actionCases = [
    ["login", "login"],
    ["register", "register"],
    ["forgot", "forgot_password"],
  ];

  for (const [key, expectedAction] of actionCases) {
    const token = tokens[key];
    if (!token) {
      console.log(`SKIP  Valid ${expectedAction} token — set TURNSTILE_TEST_TOKEN_${key.toUpperCase()}`);
      continue;
    }

    try {
      const result = await siteverify(token);
      const hostnameAllowed = typeof result.hostname === "string"
        && allowedHostnames.includes(result.hostname.toLowerCase());
      const actionMatches = result.action === expectedAction;
      record(
        `Valid ${expectedAction} token passes action + hostname checks`,
        result.success === true && actionMatches && hostnameAllowed,
        `success=${result.success}, action=${result.action || "missing"}, hostname=${result.hostname || "missing"}`,
      );
    } catch (error) {
      record(`Valid ${expectedAction} token passes action + hostname checks`, false, error.message);
    }
  }

  // Action mismatch: a login-action token must not be accepted as register.
  if (tokens.actionMismatch) {
    try {
      const result = await siteverify(tokens.actionMismatch);
      record(
        "Login token is distinguishable from register action",
        result.success === true && result.action === "login" && result.action !== "register",
        `success=${result.success}, actual action=${result.action || "missing"}, expected for this negative check=register`,
      );
    } catch (error) {
      record("Login token is distinguishable from register action", false, error.message);
    }
  } else {
    console.log("SKIP  Action mismatch check — set TURNSTILE_TEST_TOKEN_ACTION_MISMATCH from the login widget");
  }

  // An expired token must be rejected. This check is optional because obtaining
  // an expired token requires waiting until the token's lifetime has elapsed.
  if (tokens.expired) {
    try {
      const result = await siteverify(tokens.expired);
      record(
        "Expired token is rejected",
        result.success === false,
        result["error-codes"]?.join(", ") || "Siteverify returned success=false",
      );
    } catch (error) {
      record("Expired token is rejected", false, error.message);
    }
  } else {
    console.log("SKIP  Expired token is rejected — set TURNSTILE_TEST_TOKEN_EXPIRED");
  }

  // Reuse test uses a fresh dedicated token. First verification consumes it;
  // the second verification must be rejected as a duplicate.
  const replayToken = tokens.replay;
  if (replayToken) {
    try {
      const first = await siteverify(replayToken);
      const second = await siteverify(replayToken);
      record(
        "Reused token is rejected on second verification",
        first.success === true && second.success === false,
        `first=${first.success}, second=${second.success}, errors=${second["error-codes"]?.join(", ") || "none"}`,
      );
    } catch (error) {
      record("Reused token is rejected on second verification", false, error.message);
    }
  } else {
    console.log("SKIP  Reused token is rejected — set TURNSTILE_TEST_TOKEN_REPLAY with a fresh token used only for this check");
  }

  console.log("\nSummary");
  const passed = results.filter((item) => item.passed).length;
  const failed = results.length - passed;
  console.log(`${passed} passed, ${failed} failed, ${results.length} executed.`);
  console.log("SKIP cases are not counted. A valid token is consumed by Siteverify.");
  if (failed > 0) process.exitCode = 1;
}

run().catch((error) => {
  console.error("Test runner error:", error);
  process.exitCode = 1;
});
