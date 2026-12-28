import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { roles, userRoles, users } from "@/db/schema";
import { AuthorizationError, requireAnyStorePermission, requireStorePermission } from "@/lib/auth/authorization";

export const runtime = "nodejs";
const scrypt = promisify(scryptCallback);

async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, expectedHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex || !/^[a-f0-9]+$/i.test(expectedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return "scrypt$" + salt + "$" + derived.toString("hex");
}

export async function GET(request: NextRequest) {
  try {
    const { store } = await requireAnyStorePermission(["roles.read", "roles.view"]);
    const roleId = request.nextUrl.searchParams.get("roleId") || "";
    if (!roleId) return NextResponse.json({ message: "Role tidak valid." }, { status: 422 });
    const [role] = await db.select({ id: roles.id }).from(roles)
      .where(and(eq(roles.id, roleId), eq(roles.storeId, store.id))).limit(1);
    if (!role) return NextResponse.json({ message: "Role tidak ditemukan." }, { status: 404 });

    const members = await db.select({
      id: users.id, email: users.email, fullName: users.fullName,
      status: users.status, createdAt: userRoles.createdAt,
    }).from(userRoles).innerJoin(users, eq(userRoles.userId, users.id))
      .where(and(eq(userRoles.roleId, roleId), eq(userRoles.storeId, store.id)));

    const list = members.map((member) => ({
      id: member.id, email: member.email, name: member.fullName,
      status: member.status === "active" ? "Aktif" : "Nonaktif", createdAt: member.createdAt,
    })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return NextResponse.json({ users: list });
  } catch (error) {
    console.error("[admin-role-members]", error);
    const status = error instanceof AuthorizationError ? error.statusCode : 503;
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({
      message: process.env.NODE_ENV === "development" ? "Daftar user gagal dimuat: " + detail : "Daftar user gagal dimuat.",
    }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { store } = await requireStorePermission("roles.update");
    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const fullName = String(form.get("fullName") ?? "").trim();
    const roleId = String(form.get("roleId") ?? "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255 ||
        fullName.length < 2 || fullName.length > 160 || !roleId) {
      return NextResponse.json({ message: "Nama, email, atau role tidak valid." }, { status: 422 });
    }

    const [role] = await db.select({ id: roles.id, name: roles.name, code: roles.code })
      .from(roles).where(and(eq(roles.id, roleId), eq(roles.storeId, store.id))).limit(1);
    if (!role || ["store_admin", "customer"].includes(role.code)) {
      return NextResponse.json({ message: "Role tidak valid untuk penambahan admin." }, { status: 422 });
    }

    const [existing] = await db.select({ id: users.id })
      .from(users).where(eq(users.email, email)).limit(1);

    if (existing) {
      const [assignment] = await db.select({ id: userRoles.id }).from(userRoles)
        .where(and(eq(userRoles.userId, existing.id), eq(userRoles.roleId, role.id), eq(userRoles.storeId, store.id))).limit(1);
      if (assignment) return NextResponse.json({ message: "User ini sudah terdaftar pada role tersebut." }, { status: 409 });
      await db.insert(userRoles).values({ userId: existing.id, roleId: role.id, storeId: store.id }).onConflictDoNothing();
      return NextResponse.json({
        message: "User " + email + " berhasil ditambahkan ke role " + role.name + ". Password akun yang sudah ada tidak diubah.",
        created: false,
      }, { status: 201 });
    }

    const temporaryPassword = randomBytes(18).toString("base64url") + "A7!";
    const passwordHash = await hashPassword(temporaryPassword);
    const created = await db.transaction(async (tx) => {
      const [newUser] = await tx.insert(users).values({
        email, fullName, passwordHash, status: "active",
      }).returning({ id: users.id });
      if (!newUser) throw new Error("Akun user gagal dibuat.");
      await tx.insert(userRoles).values({ userId: newUser.id, roleId: role.id, storeId: store.id });
      return newUser;
    });

    return NextResponse.json({
      message: "Akun " + email + " berhasil dibuat dan ditambahkan ke role " + role.name + ".",
      created: true,
      temporaryPassword,
    }, { status: 201 });
  } catch (error) {
    console.error("[admin-role-member-create]", error);
    const status = error instanceof AuthorizationError ? error.statusCode : 503;
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({
      message: process.env.NODE_ENV === "development" ? "User gagal ditambahkan: " + detail : "User gagal ditambahkan. Periksa data dan coba lagi.",
    }, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { store, user: actor } = await requireStorePermission("roles.update");
    const body = await request.json() as { userId?: unknown; status?: unknown; adminPassword?: unknown };
    const userId = String(body.userId ?? "");
    const status = String(body.status ?? "");
    const roleId = request.nextUrl.searchParams.get("roleId") || "";
    if (!userId || !roleId || !["active", "inactive"].includes(status)) {
      return NextResponse.json({ message: "Data perubahan status tidak valid." }, { status: 422 });
    }
    const adminPassword = String(body.adminPassword ?? "");
    if (!adminPassword || adminPassword.length > 128) {
      return NextResponse.json({ message: "Password admin wajib diisi." }, { status: 422 });
    }
    const [adminAccount] = await db.select({ passwordHash: users.passwordHash, status: users.status })
      .from(users).where(eq(users.id, actor.id)).limit(1);
    if (!adminAccount || adminAccount.status !== "active" || !adminAccount.passwordHash || !(await verifyPassword(adminPassword, adminAccount.passwordHash))) {
      return NextResponse.json({ message: "Password admin tidak sesuai." }, { status: 401 });
    }
    if (userId === actor.id) {
      return NextResponse.json({ message: "Kamu tidak dapat menonaktifkan akun sendiri." }, { status: 400 });
    }
    const [role] = await db.select({ id: roles.id }).from(roles)
      .where(and(eq(roles.id, roleId), eq(roles.storeId, store.id))).limit(1);
    if (!role) return NextResponse.json({ message: "Role tidak ditemukan." }, { status: 404 });
    const [membership] = await db.select({ id: userRoles.id }).from(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId), eq(userRoles.storeId, store.id))).limit(1);
    if (!membership) return NextResponse.json({ message: "User tidak ditemukan pada role ini." }, { status: 404 });
    await db.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, userId));
    return NextResponse.json({ message: status === "active" ? "Akun user berhasil diaktifkan." : "Akun user berhasil dinonaktifkan." });
  } catch (error) {
    console.error("[admin-role-member-status]", error);
    const status = error instanceof AuthorizationError ? error.statusCode : 503;
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({
      message: process.env.NODE_ENV === "development" ? "Status user gagal diubah: " + detail : "Status user gagal diubah.",
    }, { status });
  }
}


export async function PUT(request: NextRequest) {
  try {
    const { store, user: actor } = await requireStorePermission("roles.update");
    const body = await request.json() as { userId?: unknown; adminPassword?: unknown };
    const userId = String(body.userId ?? "");
    const adminPassword = String(body.adminPassword ?? "");
    const roleId = request.nextUrl.searchParams.get("roleId") || "";
    if (!userId || !roleId || !adminPassword || adminPassword.length > 128) return NextResponse.json({ message: "Data reset password dan password admin wajib diisi." }, { status: 422 });
    if (userId === actor.id) return NextResponse.json({ message: "Gunakan pengaturan akun sendiri untuk mengganti password akunmu." }, { status: 400 });
    const [admin] = await db.select({ passwordHash: users.passwordHash, status: users.status }).from(users).where(eq(users.id, actor.id)).limit(1);
    if (!admin || admin.status !== "active" || !admin.passwordHash || !(await verifyPassword(adminPassword, admin.passwordHash))) return NextResponse.json({ message: "Password admin tidak sesuai." }, { status: 401 });
    const [role] = await db.select({ id: roles.id }).from(roles).where(and(eq(roles.id, roleId), eq(roles.storeId, store.id))).limit(1);
    if (!role) return NextResponse.json({ message: "Role tidak ditemukan." }, { status: 404 });
    const [membership] = await db.select({ id: userRoles.id }).from(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId), eq(userRoles.storeId, store.id))).limit(1);
    if (!membership) return NextResponse.json({ message: "User tidak ditemukan pada role ini." }, { status: 404 });
    const temporaryPassword = randomBytes(18).toString("base64url") + "A7!";
    const passwordHash = await hashPassword(temporaryPassword);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
    return NextResponse.json({ message: "Password user berhasil direset.", temporaryPassword });
  } catch (error) {
    console.error("[admin-role-member-reset-password]", error);
    const status = error instanceof AuthorizationError ? error.statusCode : 503;
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ message: process.env.NODE_ENV === "development" ? "Reset password gagal: " + detail : "Reset password gagal." }, { status });
  }
}
