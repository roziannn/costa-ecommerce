import "server-only";

import { and, eq } from "drizzle-orm";
import { currentUser } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { roles, stores, userRoles, users } from "@/db/schema";

const DEFAULT_STORE_SLUG = "costa-demo";

/**
 * Ensures the authenticated Clerk identity has a matching CORE_Users record.
 * A user without a role in the initial store receives the customer role.
 * Existing accounts are never linked by email automatically.
 */
export async function ensureCurrentUser() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("Authentication required.");
  }

  const clerkUserId = clerkUser.id;
  const email = clerkUser.primaryEmailAddress?.emailAddress
    ?.trim()
    .toLowerCase();

  if (!email) {
    throw new Error("Your Clerk account must have a primary email address.");
  }

  const fullName =
    clerkUser.fullName?.trim() ||
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    null;

  let [appUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);

  if (!appUser) {
    const [existingEmailUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingEmailUser) {
      throw new Error(
        "An account with this email already exists. Account linking must be completed by an administrator.",
      );
    }

    await db
      .insert(users)
      .values({ clerkUserId, email, fullName, status: "active" })
      .onConflictDoNothing();

    [appUser] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);
  } else if (appUser.fullName !== fullName) {
    const [updatedUser] = await db
      .update(users)
      .set({ fullName, updatedAt: new Date() })
      .where(eq(users.id, appUser.id))
      .returning();

    appUser = updatedUser ?? appUser;
  }

  if (!appUser) {
    throw new Error("Unable to synchronize your account. Please try again.");
  }

  if (appUser.status !== "active") {
    throw new Error("This account is inactive. Please contact the store administrator.");
  }

  const [store] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(and(eq(stores.slug, DEFAULT_STORE_SLUG), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    throw new Error("The default store is not configured or is inactive.");
  }

  const [existingStoreRole] = await db
    .select({ id: userRoles.id })
    .from(userRoles)
    .where(and(eq(userRoles.userId, appUser.id), eq(userRoles.storeId, store.id)))
    .limit(1);

  if (!existingStoreRole) {
    const [customerRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(and(eq(roles.storeId, store.id), eq(roles.code, "customer")))
      .limit(1);

    if (!customerRole) {
      throw new Error("The customer role is not configured for the default store.");
    }

    await db
      .insert(userRoles)
      .values({ userId: appUser.id, roleId: customerRole.id, storeId: store.id })
      .onConflictDoNothing();
  }

  return appUser;
}
