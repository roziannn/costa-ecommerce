import "server-only";

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db/client";
import { authTokens, customers, roles, sessions, stores, userRoles, users } from "@/db/schema";
import { sendBrevoEmail } from "@/lib/email/brevo";

const scrypt = promisify(scryptCallback);
const STORE_SLUG = "costa-demo";
const CUSTOMER_COOKIE = "costa_customer_session";
const SESSION_DAYS = 30;
const VERIFY_TOKEN_HOURS = 24;
const RESET_TOKEN_MINUTES = 30;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, expectedHex] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function getStore() {
  const [store] = await db.select({ id: stores.id, name: stores.name }).from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active"))).limit(1);
  if (!store) throw new Error("Store is not configured.");
  return store;
}

async function createOneTimeToken(userId: string, purpose: "verify_email" | "reset_password", hours: number) {
  const rawToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  await db.update(authTokens).set({ consumedAt: new Date() })
    .where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose), isNull(authTokens.consumedAt)));
  await db.insert(authTokens).values({ userId, tokenHash: sha256(rawToken), purpose, expiresAt });
  return rawToken;
}

async function sendVerificationEmail(email: string, fullName: string, token: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (!baseUrl) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL("/api/auth/customer/verify", baseUrl);
  url.searchParams.set("token", token);
  const safeName = escapeHtml(fullName);
  await sendBrevoEmail({
    to: { email, name: fullName },
    subject: "Verifikasi email akun Costa",
    textContent: `Halo ${fullName}, verifikasi email akun Costa melalui tautan berikut: ${url.toString()}. Tautan berlaku 24 jam.`,
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171717"><h2>Selamat datang di Costa</h2><p>Halo ${safeName},</p><p>Konfirmasi alamat email untuk mengaktifkan akun Costa kamu.</p><p style="margin:28px 0"><a href="${url.toString()}" style="background:#111;color:#fff;padding:13px 22px;border-radius:999px;text-decoration:none">Verifikasi email</a></p><p style="font-size:13px;color:#666">Tautan ini berlaku selama 24 jam. Jika kamu tidak membuat akun Costa, abaikan email ini.</p></div>`,
  });
}

export async function registerCustomer(input: { email: string; password: string; fullName: string }) {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return { ok: false as const, message: "Format email tidak valid." };
  }
  if (fullName.length < 2 || fullName.length > 160) {
    return { ok: false as const, message: "Nama harus terdiri dari 2–160 karakter." };
  }
  if (input.password.length < 10 || input.password.length > 128) {
    return { ok: false as const, message: "Password minimal 10 karakter." };
  }

  const [existing] = await db.select({ id: users.id, clerkUserId: users.clerkUserId, passwordHash: users.passwordHash })
    .from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return { ok: false as const, message: "Email sudah terdaftar. Silakan masuk atau gunakan pemulihan akun." };
  }

  const store = await getStore();
  const passwordHash = await hashPassword(input.password);
  const [user] = await db.insert(users).values({
    email, fullName, passwordHash, status: "active", emailVerifiedAt: null,
  }).returning({ id: users.id });

  if (!user) throw new Error("Unable to create customer account.");

  const [customerRole] = await db.select({ id: roles.id }).from(roles)
    .where(and(eq(roles.storeId, store.id), eq(roles.code, "customer"))).limit(1);
  if (!customerRole) {
    await db.delete(users).where(eq(users.id, user.id));
    throw new Error("Customer role is not configured.");
  }

  await db.insert(userRoles).values({ userId: user.id, roleId: customerRole.id, storeId: store.id });
  await db.insert(customers).values({
    storeId: store.id, userId: user.id, email, fullName, status: "active",
  });

  const token = await createOneTimeToken(user.id, "verify_email", VERIFY_TOKEN_HOURS);
  try {
    await sendVerificationEmail(email, fullName, token);
  } catch (error) {
    await db.delete(users).where(eq(users.id, user.id));
    throw error;
  }

  return { ok: true as const };
}

export async function verifyCustomerEmail(token: string) {
  if (!token || token.length > 200) return false;
  const [record] = await db.select({ id: authTokens.id, userId: authTokens.userId })
    .from(authTokens).where(and(
      eq(authTokens.tokenHash, sha256(token)),
      eq(authTokens.purpose, "verify_email"),
      isNull(authTokens.consumedAt),
      gt(authTokens.expiresAt, new Date()),
    )).limit(1);
  if (!record) return false;

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.update(users).set({ emailVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, record.userId));
    await tx.update(authTokens).set({ consumedAt: now }).where(eq(authTokens.id, record.id));
  });
  return true;
}

export async function loginCustomer(emailInput: string, password: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || user.status !== "active" || !user.passwordHash || !user.emailVerifiedAt) {
    return { ok: false as const, message: "Email atau password salah, atau email belum diverifikasi." };
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    return { ok: false as const, message: "Email atau password salah, atau email belum diverifikasi." };
  }

  const store = await getStore();
  const [customerGrant] = await db.select({ id: userRoles.id }).from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(and(eq(userRoles.userId, user.id), eq(userRoles.storeId, store.id), eq(roles.code, "customer"), eq(roles.storeId, store.id)))
    .limit(1);
  if (!customerGrant) return { ok: false as const, message: "Akun pelanggan tidak memiliki akses toko." };

  const rawToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ userId: user.id, tokenHash: sha256(rawToken), expiresAt });
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE, rawToken, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", expires: expiresAt,
  });
  await db.update(users).set({ lastLoginAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
  return { ok: true as const, user: { id: user.id, email: user.email, fullName: user.fullName } };
}

export async function getCustomerSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (!rawToken) return null;
  const store = await getStore();
  const [session] = await db.select({
    sessionId: sessions.id, userId: users.id, email: users.email, fullName: users.fullName,
  }).from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(and(
      eq(sessions.tokenHash, sha256(rawToken)), isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date()), eq(users.status, "active"),
      eq(roles.code, "customer"), eq(roles.storeId, store.id),
      eq(userRoles.storeId, store.id),
    )).limit(1);
  return session ? { id: session.userId, email: session.email, fullName: session.fullName } : null;
}

export async function logoutCustomer() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (rawToken) {
    await db.update(sessions).set({ revokedAt: new Date() })
      .where(and(eq(sessions.tokenHash, sha256(rawToken)), isNull(sessions.revokedAt)));
  }
  cookieStore.delete(CUSTOMER_COOKIE);
}

export async function requestCustomerPasswordReset(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select({ id: users.id, email: users.email, fullName: users.fullName })
    .from(users).where(eq(users.email, email)).limit(1);
  // Always return success to avoid disclosing whether an account exists.
  if (!user || !user.fullName) return;
  const token = await createOneTimeToken(user.id, "reset_password", RESET_TOKEN_MINUTES / 60);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (!baseUrl) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  const url = new URL("/reset-password", baseUrl);
  url.searchParams.set("token", token);
  await sendBrevoEmail({
    to: { email: user.email, name: user.fullName },
    subject: "Reset password akun Costa",
    textContent: `Gunakan tautan ini untuk mengatur ulang password Costa: ${url.toString()}. Tautan berlaku 30 menit.`,
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171717"><h2>Reset password Costa</h2><p>Halo ${escapeHtml(user.fullName)},</p><p>Kami menerima permintaan untuk mengatur ulang password akunmu.</p><p style="margin:28px 0"><a href="${url.toString()}" style="background:#111;color:#fff;padding:13px 22px;border-radius:999px;text-decoration:none">Atur ulang password</a></p><p style="font-size:13px;color:#666">Tautan berlaku 30 menit. Jika bukan kamu yang meminta, abaikan email ini.</p></div>`,
  });
}

export async function resetCustomerPassword(token: string, password: string) {
  if (!token || token.length > 200 || password.length < 10 || password.length > 128) return false;
  const [record] = await db.select({ id: authTokens.id, userId: authTokens.userId })
    .from(authTokens).where(and(
      eq(authTokens.tokenHash, sha256(token)), eq(authTokens.purpose, "reset_password"),
      isNull(authTokens.consumedAt), gt(authTokens.expiresAt, new Date()),
    )).limit(1);
  if (!record) return false;
  const now = new Date();
  const passwordHash = await hashPassword(password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, record.userId));
    await tx.update(authTokens).set({ consumedAt: now }).where(eq(authTokens.id, record.id));
    await tx.update(sessions).set({ revokedAt: now }).where(and(eq(sessions.userId, record.userId), isNull(sessions.revokedAt)));
  });
  return true;
}
