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
import { ensureCurrentUser } from "@/lib/auth/ensure-current-user";

export const DEFAULT_STORE_SLUG = "costa-demo";

/**
 * Authorization failures can be translated to HTTP responses by route handlers.
 */
export class AuthorizationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 401 | 403 | 404 = 403,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Verifies that the authenticated user has a permission in the initial store.
 * Call only from server components, route handlers, or server actions.
 */
export async function requireStorePermission(permissionCode: string) {
  const appUser = await ensureCurrentUser();

  const [store] = await db
    .select({ id: stores.id, name: stores.name, slug: stores.slug })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    throw new AuthorizationError("Store not found or inactive.", 404);
  }

  const [grant] = await db
    .select({
      roleId: roles.id,
      roleCode: roles.code,
      permissionCode: permissions.code,
    })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(
      and(
        eq(userRoles.userId, appUser.id),
        eq(userRoles.storeId, store.id),
        eq(roles.storeId, store.id),
        eq(permissions.code, permissionCode),
      ),
    )
    .limit(1);

  if (!grant) {
    throw new AuthorizationError("You do not have permission to perform this action.", 403);
  }

  return {
    user: appUser,
    store,
    role: { id: grant.roleId, code: grant.roleCode },
    permission: grant.permissionCode,
  };
}

/**
 * Checks one or more role codes within the initial store.
 * Prefer permission checks for individual business operations.
 */
export async function requireStoreRole(roleCodes: string[]) {
  if (roleCodes.length === 0) {
    throw new AuthorizationError("At least one role is required.", 403);
  }

  const appUser = await ensureCurrentUser();

  const [store] = await db
    .select({ id: stores.id, name: stores.name, slug: stores.slug })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    throw new AuthorizationError("Store not found or inactive.", 404);
  }

  const [assignment] = await db
    .select({ roleId: roles.id, roleCode: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(
      and(
        eq(userRoles.userId, appUser.id),
        eq(userRoles.storeId, store.id),
        eq(roles.storeId, store.id),
        inArray(roles.code, roleCodes),
      ),
    )
    .limit(1);

  if (!assignment) {
    throw new AuthorizationError("You do not have access to this store area.", 403);
  }

  return {
    user: appUser,
    store,
    role: { id: assignment.roleId, code: assignment.roleCode },
  };
}
