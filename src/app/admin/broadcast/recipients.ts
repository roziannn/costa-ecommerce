import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { roles, userRoles, users } from "@/db/schema";

/** Penerima broadcast: akun pelanggan aktif di toko ini. */
export function getBroadcastRecipients(storeId: string) {
  return db.selectDistinct({ email: users.email, fullName: users.fullName }).from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .where(and(eq(userRoles.storeId, storeId), eq(roles.code, "customer"), eq(users.status, "active")))
    .orderBy(asc(users.email));
}
