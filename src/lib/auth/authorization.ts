import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db/client";
import {
  permissions,
  rolePermissions,
  roles,
  stores,
  userRoles,
} from "@/db/schema";
import { getDemoAdminSession } from "@/lib/auth/demo-session";

export const DEFAULT_STORE_SLUG = "costa-demo";

export class AuthorizationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 401 | 403 | 404 = 403,
  ) {
    super(message);
    this.name = "AuthorizationError";
    if (statusCode === 403 || statusCode === 401) {
      Object.defineProperty(this, "digest", {
        value: statusCode === 403 ? "AUTH-403" : "AUTH-401",
        enumerable: true,
        configurable: false,
      });
    }
  }
}

async function getNativeSessionAndStore() {
  const session = await getDemoAdminSession();
  if (!session) throw new AuthorizationError("Authentication required.", 401);

  const [store] = await db
    .select({ id: stores.id, name: stores.name, slug: stores.slug })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) throw new AuthorizationError("Store not found or inactive.", 404);
  return { session, store };
}

/** Checks a current database permission grant for the signed-in Costa admin. */
export async function requireStorePermission(permissionCode: string) {
  const { session, store } = await getNativeSessionAndStore();
  const [grant] = await db
    .select({ roleId: roles.id, roleCode: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(and(
      eq(userRoles.userId, session.userId),
      eq(userRoles.storeId, store.id),
      eq(roles.storeId, store.id),
      eq(permissions.code, permissionCode),
    ))
    .limit(1);

  if (!grant) throw new AuthorizationError("You do not have permission to perform this action.", 403);

  return {
    user: { id: session.userId, email: session.email, fullName: session.fullName },
    store,
    role: { id: grant.roleId, code: grant.roleCode },
    permission: permissionCode,
  };
}

/** Enforces one CRUD permission for a module, e.g. pages.read or pages.update. */
export async function requireModulePermission(moduleCode: string, action: "read" | "create" | "update" | "delete") {
  const normalized = moduleCode.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!normalized) throw new AuthorizationError("A valid module code is required.", 403);
  return requireStorePermission(`${normalized}.${action}`);
}

/** Checks one or more role codes using the current database assignment. */
export async function requireStoreRole(roleCodes: string[]) {
  if (!roleCodes.length) throw new AuthorizationError("At least one role is required.", 403);
  const { session, store } = await getNativeSessionAndStore();
  const [assignment] = await db
    .select({ roleId: roles.id, roleCode: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(and(
      eq(userRoles.userId, session.userId),
      eq(userRoles.storeId, store.id),
      eq(roles.storeId, store.id),
      inArray(roles.code, roleCodes),
    ))
    .limit(1);

  if (!assignment) throw new AuthorizationError("You do not have access to this store area.", 403);
  return {
    user: { id: session.userId, email: session.email, fullName: session.fullName },
    store,
    role: { id: assignment.roleId, code: assignment.roleCode },
  };
}

export async function requireAnyStorePermission(permissionCodes: string[]) {
  if (!permissionCodes.length) throw new AuthorizationError("At least one permission is required.", 403);
  let denied: AuthorizationError | undefined;
  for (const code of permissionCodes) {
    try {
      return await requireStorePermission(code);
    } catch (error) {
      if (!(error instanceof AuthorizationError) || error.statusCode !== 403) throw error;
      denied = error;
    }
  }
  throw denied ?? new AuthorizationError("You do not have permission to perform this action.", 403);
}
