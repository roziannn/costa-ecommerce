import "server-only";

import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db/client";
import { buildAdminAccessSnapshot } from "@/lib/auth/admin-menu";
import {
  permissions,
  rolePermissions,
  roles,
  sessions,
  stores,
  userRoles,
  users,
} from "@/db/schema";

const scrypt = promisify(scryptCallback);
const COOKIE_NAME = "costa_admin_session";
const SESSION_DAYS = 7;
const STORE_SLUG = "costa-demo";

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, expectedHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex || !/^[a-f0-9]+$/i.test(expectedHex)) return false;

  const expected = Buffer.from(expectedHex, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function hasAdminAccess(userId: string, storeId: string) {
  const [grant] = await db
    .select({ id: userRoles.id })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(and(
      eq(userRoles.userId, userId),
      eq(userRoles.storeId, storeId),
      eq(roles.storeId, storeId),
    ))
    .limit(1);

  return Boolean(grant);
}

export async function createDemoAdminSession(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

  if (!user || user.status !== "active" || !user.passwordHash) return false;
  if (!(await verifyPassword(password, user.passwordHash))) return false;

  const [store] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store || !(await hasAdminAccess(user.id, store.id))) return false;

  const rawToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId: user.id,
    tokenHash: sha256(rawToken),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  await db.update(users).set({ lastLoginAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
  return true;
}

export async function getDemoAdminSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const [session] = await db
    .select({ userId: users.id, email: users.email, fullName: users.fullName, storeId: stores.id })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(stores, eq(stores.slug, STORE_SLUG))
    .where(and(
      eq(sessions.tokenHash, sha256(rawToken)),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date()),
      eq(users.status, "active"),
      eq(stores.status, "active"),
    ))
    .limit(1);

  if (!session || !(await hasAdminAccess(session.userId, session.storeId))) return null;

  // Rebuild from current DB grants so revoked permissions take effect immediately.
  const grants = await db
    .selectDistinct({ code: permissions.code, module: permissions.module })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(and(
      eq(userRoles.userId, session.userId),
      eq(userRoles.storeId, session.storeId),
      eq(roles.storeId, session.storeId),
    ));

  return {
    userId: session.userId,
    email: session.email,
    fullName: session.fullName,
    roleCode: null,
    access: buildAdminAccessSnapshot(
      { id: session.userId, email: session.email, fullName: session.fullName },
      grants,
    ),
  };
}

export async function destroyDemoAdminSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(COOKIE_NAME)?.value;

  if (rawToken) {
    await db.update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.tokenHash, sha256(rawToken)), isNull(sessions.revokedAt)));
  }

  cookieStore.delete(COOKIE_NAME);
}
