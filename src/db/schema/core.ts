import { sql } from "drizzle-orm";

import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const stores = pgTable("CORE_Stores", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  defaultCurrency: varchar("default_currency", { length: 3 }).default("IDR").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Asia/Jakarta").notNull(),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_Stores_slug_uq").on(t.slug),
  index("CORE_Stores_status_idx").on(t.status),
]);

export const storeSettings = pgTable("CORE_StoreSettings", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  settingKey: varchar("setting_key", { length: 120 }).notNull(),
  settingValue: jsonb("setting_value").notNull(),
  isPublic: boolean("is_public").default(false).notNull(),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_StoreSettings_store_key_uq").on(t.storeId, t.settingKey),
  index("CORE_StoreSettings_store_idx").on(t.storeId),
]);

export const storeDomains = pgTable("CORE_StoreDomains", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  hostname: varchar("hostname", { length: 255 }).notNull(),
  isPrimary: boolean("is_primary").default(false).notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_StoreDomains_hostname_uq").on(t.hostname),
  index("CORE_StoreDomains_store_idx").on(t.storeId),
]);

export const storeThemes = pgTable("CORE_StoreThemes", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  themeKey: varchar("theme_key", { length: 80 }).notNull(),
  tokens: jsonb("tokens").default({}).notNull(),
  isActive: boolean("is_active").default(false).notNull(),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_StoreThemes_store_key_uq").on(t.storeId, t.themeKey),
  index("CORE_StoreThemes_store_idx").on(t.storeId),
]);

export const users = pgTable("CORE_Users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkUserId: varchar("clerk_user_id", { length: 255 }),
  email: varchar("email", { length: 255 }).notNull(),
  passwordHash: text("password_hash"),
  fullName: varchar("full_name", { length: 160 }),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_Users_email_uq").on(t.email),
  uniqueIndex("CORE_Users_clerk_user_id_uq").on(t.clerkUserId),
  index("CORE_Users_status_idx").on(t.status),
]);

export const authTokens = pgTable("CORE_AuthTokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: uuid("role_id").references(() => roles.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  purpose: varchar("purpose", { length: 32 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_AuthTokens_token_hash_uq").on(t.tokenHash),
  index("CORE_AuthTokens_user_purpose_idx").on(t.userId, t.purpose),
  index("CORE_AuthTokens_expiry_idx").on(t.expiresAt),
]);

export const roles = pgTable("CORE_Roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").references(() => stores.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 80 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  createdBy: varchar("created_by", { length: 255 }),
  isSystem: boolean("is_system").default(false).notNull(),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_Roles_store_code_uq").on(t.storeId, t.code).where(sql`${t.storeId} IS NOT NULL`),
  uniqueIndex("CORE_Roles_global_code_uq").on(t.code).where(sql`${t.storeId} IS NULL`),
  index("CORE_Roles_store_idx").on(t.storeId),
]);

export const permissions = pgTable("CORE_Permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 120 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  module: varchar("module", { length: 80 }).notNull(),
  ...timestamps,
}, (t) => [
  uniqueIndex("CORE_Permissions_code_uq").on(t.code),
  index("CORE_Permissions_module_idx").on(t.module),
]);

export const userRoles = pgTable("CORE_UserRoles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  storeId: uuid("store_id").references(() => stores.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_UserRoles_store_assignment_uq").on(t.userId, t.roleId, t.storeId).where(sql`${t.storeId} IS NOT NULL`),
  uniqueIndex("CORE_UserRoles_global_assignment_uq").on(t.userId, t.roleId).where(sql`${t.storeId} IS NULL`),
  index("CORE_UserRoles_store_idx").on(t.storeId),
]);

export const rolePermissions = pgTable("CORE_RolePermissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  permissionId: uuid("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_RolePermissions_role_permission_uq").on(t.roleId, t.permissionId),
]);

export const sessions = pgTable("CORE_Sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("CORE_Sessions_token_hash_uq").on(t.tokenHash),
  index("CORE_Sessions_user_expiry_idx").on(t.userId, t.expiresAt),
]);
