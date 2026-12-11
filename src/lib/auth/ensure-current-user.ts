import "server-only";

import { eq } from "drizzle-orm";
import { currentUser } from "@clerk/nextjs/server";

import { db } from "@/db/client";
import { users } from "@/db/schema";

/**
 * Ensures the authenticated Clerk identity has a matching CORE_Users record.
 *
 * Existing accounts are never linked by email automatically. This prevents
 * an unrelated Clerk identity from inheriting an existing account's roles.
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

  const [linkedUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);

  if (linkedUser) {
    if (linkedUser.status !== "active") {
      throw new Error("This account is inactive. Please contact the store administrator.");
    }

    if (linkedUser.fullName !== fullName) {
      const [updatedUser] = await db
        .update(users)
        .set({ fullName, updatedAt: new Date() })
        .where(eq(users.id, linkedUser.id))
        .returning();

      return updatedUser ?? linkedUser;
    }

    return linkedUser;
  }

  const [existingEmailUser] = await db
    .select({ id: users.id, clerkUserId: users.clerkUserId })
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
    .values({
      clerkUserId,
      email,
      fullName,
      status: "active",
    })
    .onConflictDoNothing();

  const [createdOrExistingUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);

  if (!createdOrExistingUser) {
    throw new Error("Unable to synchronize your account. Please try again.");
  }

  if (createdOrExistingUser.status !== "active") {
    throw new Error("This account is inactive. Please contact the store administrator.");
  }

  return createdOrExistingUser;
}
