import { eq, inArray, getTableColumns } from "drizzle-orm";
import * as schema from "@/db/schema";
import { db } from "@/db/client";

const directTableNames = [
  "storeSettings", "storeDomains", "storeThemes",
  "brands", "categories", "products", "productVariants", "productDiscounts", "productImages", "productAttributes",
  "customers", "customerAddresses", "wishlists", "carts",
  "inventories", "inventoryMovements", "stockReservations",
  "orders",
  "paymentProviders", "paymentMethods", "payments",
  "discounts", "vouchers", "voucherUsages",
  "shippingCouriers", "shippingRates", "shipments",
  "mediaAssets", "pages", "navigationMenus", "articles", "articleCategories",
  "digitalProductFiles", "digitalProductLicenses",
  "reviews", "storeReports", "orderRatings", "analyticsEvents", "helpFaqs",
] as const;

const childRelations = [
  { table: "productAttributeValues", parent: "productAttributes", foreignKey: "attributeId" },
  { table: "productCategories", parent: "products", foreignKey: "productId" },
  { table: "wishlistItems", parent: "wishlists", foreignKey: "wishlistId" },
  { table: "cartItems", parent: "carts", foreignKey: "cartId" },
  { table: "orderItems", parent: "orders", foreignKey: "orderId" },
  { table: "orderAddresses", parent: "orders", foreignKey: "orderId" },
  { table: "orderStatusHistories", parent: "orders", foreignKey: "orderId" },
  { table: "paymentTransactions", parent: "payments", foreignKey: "paymentId" },
  { table: "paymentProofs", parent: "payments", foreignKey: "paymentId" },
  { table: "refunds", parent: "payments", foreignKey: "paymentId" },
  { table: "shippingServices", parent: "shippingCouriers", foreignKey: "courierId" },
  { table: "shipmentTrackingHistories", parent: "shipments", foreignKey: "shipmentId" },
  { table: "pageSections", parent: "pages", foreignKey: "pageId" },
  { table: "navigationItems", parent: "navigationMenus", foreignKey: "menuId" },
  { table: "digitalProductDownloads", parent: "digitalProductLicenses", foreignKey: "licenseId" },
] as const;

const exportChildRelations = childRelations;

const insertOrder = [
  "storeSettings", "storeDomains", "storeThemes",
  "brands", "categories", "productAttributes", "customers",
  "products", "productVariants", "productDiscounts", "productImages", "productAttributeValues", "productCategories",
  "customerAddresses", "wishlists", "wishlistItems", "carts", "cartItems",
  "orders", "orderItems", "orderAddresses", "orderStatusHistories", "orderRatings",
  "paymentProviders", "paymentMethods", "payments", "paymentTransactions", "paymentProofs", "refunds",
  "discounts", "vouchers", "voucherUsages",
  "inventories", "inventoryMovements", "stockReservations",
  "shippingCouriers", "shippingServices", "shippingRates", "shipments", "shipmentTrackingHistories",
  "mediaAssets", "pages", "pageSections", "navigationMenus", "navigationItems",
  "articles", "articleCategories", "helpFaqs",
  "digitalProductFiles", "digitalProductLicenses", "digitalProductDownloads",
  "reviews", "storeReports", "analyticsEvents",
] as const;

const deleteOrder = [
  "digitalProductLicenses", "digitalProductFiles", "voucherUsages", "shipments",
  "stockReservations", "inventoryMovements", "reviews", "orderRatings",
  "payments", "orders", "inventories", "carts", "wishlists",
  "productImages", "productDiscounts", "productVariants", "products", "productAttributes",
  "customerAddresses", "customers", "paymentMethods", "paymentProviders",
  "shippingRates", "shippingCouriers", "pages", "navigationMenus", "mediaAssets",
  "articles", "articleCategories", "helpFaqs", "discounts", "vouchers",
  "storeReports", "analyticsEvents", "storeSettings", "storeDomains", "storeThemes",
  "brands", "categories",
] as const;

const deleteChildRelations = [...childRelations] as const;

type TableName = typeof directTableNames[number] | typeof childRelations[number]["table"];
type BackupTables = Record<TableName, Record<string, unknown>[]>;

function getTable(name: string): any {
  return (schema as unknown as Record<string, unknown>)[name] as any;
}

function omitSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(omitSecrets);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (/(secret|token|password|private.?key|api.?key|access.?key|credential|webhook.?key)/i.test(key)) continue;
    result[key] = omitSecrets(nested);
  }
  return result;
}

function sanitizeRows(tableName: string, rows: Record<string, unknown>[]) {
  if (tableName === "paymentProviders" || tableName === "shippingCouriers") {
    return rows.map((row) => ({ ...row, config: omitSecrets(row.config ?? {}) }));
  }
  if (tableName === "storeSettings") {
    return rows.map((row) => ({ ...row, settingValue: omitSecrets(row.settingValue ?? {}) }));
  }
  if (tableName === "storeThemes") {
    return rows.map((row) => ({ ...row, tokens: omitSecrets(row.tokens ?? {}) }));
  }
  return rows;
}

export async function createStoreBackup(store: { id: string; slug: string; name: string }) {
  const tables = {} as BackupTables;

  for (const tableName of directTableNames) {
    const table = getTable(tableName);
    const columns = getTableColumns(table);
    const rows = await db.select().from(table).where(eq(columns.storeId, store.id));
    tables[tableName] = sanitizeRows(tableName, rows as Record<string, unknown>[]);
  }

  for (const relation of exportChildRelations) {
    const parentRows = tables[relation.parent as TableName] ?? [];
    const parentIds = parentRows.map((row) => row.id).filter((id): id is string => typeof id === "string");
    if (!parentIds.length) {
      tables[relation.table] = [];
      continue;
    }
    const childTable = getTable(relation.table);
    const childColumn = getTableColumns(childTable)[relation.foreignKey];
    const rows = await db.select().from(childTable).where(inArray(childColumn, parentIds));
    tables[relation.table] = rows as Record<string, unknown>[];
  }

  return {
    format: "costa-commerce-store-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    store: { slug: store.slug, name: store.name },
    tables,
  };
}

function reviveRow(tableName: string, raw: Record<string, unknown>, storeId: string, existingUserIds: Set<string>) {
  const table = getTable(tableName);
  const columns = getTableColumns(table) as Record<string, any>;
  const row: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(raw)) {
    const column = columns[key];
    if (!column) continue;
    if (value !== null && typeof value === "string" && String(column.columnType).includes("Timestamp")) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error(`Invalid date value in ${tableName}.`);
      row[key] = date;
    } else {
      row[key] = value;
    }
  }

  if (columns.storeId) row.storeId = storeId;
  if (tableName === "customers" && typeof row.userId === "string" && !existingUserIds.has(row.userId)) row.userId = null;
  if (typeof row.id !== "string") throw new Error(`Invalid row identifier in ${tableName}.`);
  return row;
}

function validateRows(payload: any): asserts payload is { format: string; version: number; store: { slug: string }; tables: BackupTables } {
  if (!payload || payload.format !== "costa-commerce-store-backup" || payload.version !== 1) {
    throw new Error("Format backup tidak dikenali atau versinya tidak didukung.");
  }
  if (!payload.store || typeof payload.store.slug !== "string" || !payload.tables || typeof payload.tables !== "object") {
    throw new Error("Struktur file backup tidak lengkap.");
  }

  const expectedNames = [...directTableNames, ...childRelations.map((relation) => relation.table)];
  const actualNames = Object.keys(payload.tables);
  if (actualNames.length !== expectedNames.length || expectedNames.some((name) => !Array.isArray(payload.tables[name]))) {
    throw new Error("Backup tidak lengkap atau berisi tabel yang tidak sesuai.");
  }

  let totalRows = 0;
  for (const name of expectedNames) {
    const rows = payload.tables[name];
    totalRows += rows.length;
    if (rows.some((row: unknown) => !row || typeof row !== "object" || Array.isArray(row))) {
      throw new Error(`Data pada tabel ${name} tidak valid.`);
    }
  }
  if (totalRows > 100_000) throw new Error("Backup berisi terlalu banyak data untuk diproses sekaligus.");
}

export async function restoreStoreBackup(payload: unknown, store: { id: string; slug: string }) {
  validateRows(payload);
  if (payload.store.slug !== store.slug) {
    throw new Error("Backup ini berasal dari store yang berbeda. Restore hanya diizinkan ke store dengan slug yang sama.");
  }

  const totalRows = [...directTableNames, ...childRelations.map((relation) => relation.table)]
    .reduce((sum, name) => sum + payload.tables[name].length, 0);

  await db.transaction(async (tx) => {
    const userIds = payload.tables.customers
      .map((row) => row.userId)
      .filter((id): id is string => typeof id === "string");
    const userTable = getTable("users");
    const existingUserRows = userIds.length
      ? await tx.select({ id: userTable.id }).from(userTable).where(inArray(userTable.id, userIds))
      : [];
    const existingUserIds = new Set(existingUserRows.map((row: { id: string }) => row.id));

    for (const relation of deleteChildRelations) {
      const parent = getTable(relation.parent);
      const parentColumns = getTableColumns(parent);
      const parentRows = await tx.select({ id: parentColumns.id }).from(parent).where(eq(parentColumns.storeId, store.id));
      const ids = parentRows.map((row: { id: string }) => row.id);
      if (ids.length) {
        const child = getTable(relation.table);
        const childColumn = getTableColumns(child)[relation.foreignKey];
        await tx.delete(child).where(inArray(childColumn, ids));
      }
    }

    for (const tableName of deleteOrder) {
      const table = getTable(tableName);
      const columns = getTableColumns(table);
      await tx.delete(table).where(eq(columns.storeId, store.id));
    }

    for (const tableName of insertOrder) {
      const rawRows = payload.tables[tableName as TableName];
      if (!rawRows.length) continue;
      const table = getTable(tableName);
      const rows = rawRows.map((row) => reviveRow(tableName, row, store.id, existingUserIds));
      for (let offset = 0; offset < rows.length; offset += 250) {
        await tx.insert(table).values(rows.slice(offset, offset + 250) as any);
      }
    }
  });

  return { totalRows };
}
