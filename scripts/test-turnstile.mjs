#!/usr/bin/env node

/**
 * Safe Turnstile API smoke test.
 *
 * Sends requests with a missing CAPTCHA token to the protected customer
 * authentication endpoints. Each endpoint must reject the request with 403.
 * These checks stop before login/register/forgot-password business logic,
 * so they do not create accounts, attempt authentication, or send emails.
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 node scripts/test-turnstile.mjs
 *
 * PowerShell:
 *   $env:BASE_URL="http://localhost:3000"; node scripts/test-turnstile.mjs
 */

const baseUrl = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const cases = [
  {
    name: "Customer login rejects missing CAPTCHA",
    path: "/api/auth/customer/login",
    body: { email: "turnstile-test@example.invalid", password: "not-a-real-password" },
  },
  {
    name: "Customer registration rejects missing CAPTCHA",
    path: "/api/auth/customer/register",
    body: {
      fullName: "Turnstile Test",
      email: "turnstile-test@example.invalid",
      password: "NotARealPassword123!",
    },
  },
  {
    name: "Forgot password rejects missing CAPTCHA",
    path: "/api/auth/customer/forgot-password",
    body: { email: "turnstile-test@example.invalid" },
  },
];

let failed = 0;

console.log(`Turnstile API smoke test: ${baseUrl}\n`);

for (const testCase of cases) {
  try {
    const response = await fetch(`${baseUrl}${testCase.path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testCase.body),
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 403) {
      console.log(`PASS  ${testCase.name} (HTTP ${response.status})`);
    } else {
      failed += 1;
      const responseBody = await response.text();
      console.error(
        `FAIL  ${testCase.name}: expected HTTP 403, received HTTP ${response.status}`,
      );
      if (responseBody) console.error(`      Response: ${responseBody.slice(0, 300)}`);
    }
  } catch (error) {
    failed += 1;
    console.error(
      `FAIL  ${testCase.name}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

console.log(`\nResult: ${cases.length - failed}/${cases.length} checks passed.`);

if (failed > 0) {
  console.error("Turnstile smoke test FAILED.");
  process.exitCode = 1;
} else {
  console.log("Turnstile smoke test PASSED.");  
}
