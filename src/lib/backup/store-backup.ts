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

const foreignKeyRelations: { table: string; column: string; references: string; optional?: boolean }[] = [
  { table: "categories", column: "parentId", references: "categories", optional: true },
  { table: "products", column: "brandId", references: "brands", optional: true },
  { table: "productVariants", column: "productId", references: "products" },
  { table: "productDiscounts", column: "productId", references: "products" },
  { table: "productImages", column: "productId", references: "products" },
  { table: "productImages", column: "variantId", references: "productVariants", optional: true },
  { table: "productAttributeValues", column: "attributeId", references: "productAttributes" },
  { table: "productCategories", column: "productId", references: "products" },
  { table: "productCategories", column: "categoryId", references: "categories" },
  { table: "customerAddresses", column: "customerId", references: "customers" },
  { table: "wishlists", column: "customerId", references: "customers" },
  { table: "wishlistItems", column: "wishlistId", references: "wishlists" },
  { table: "wishlistItems", column: "productId", references: "products" },
  { table: "carts", column: "customerId", references: "customers", optional: true },
  { table: "cartItems", column: "cartId", references: "carts" },
  { table: "cartItems", column: "variantId", references: "productVariants" },
  { table: "inventories", column: "variantId", references: "productVariants" },
  { table: "inventoryMovements", column: "inventoryId", references: "inventories" },
  { table: "stockReservations", column: "inventoryId", references: "inventories" },
  { table: "stockReservations", column: "orderId", references: "orders", optional: true },
  { table: "orders", column: "customerId", references: "customers", optional: true },
  { table: "orderItems", column: "orderId", references: "orders" },
  { table: "orderAddresses", column: "orderId", references: "orders" },
  { table: "orderStatusHistories", column: "orderId", references: "orders" },
  { table: "paymentMethods", column: "providerId", references: "paymentProviders", optional: true },
  { table: "payments", column: "orderId", references: "orders" },
  { table: "payments", column: "paymentMethodId", references: "paymentMethods", optional: true },
  { table: "paymentTransactions", column: "paymentId", references: "payments" },
  { table: "paymentProofs", column: "paymentId", references: "payments" },
  { table: "refunds", column: "paymentId", references: "payments" },
  { table: "voucherUsages", column: "voucherId", references: "vouchers" },
  { table: "voucherUsages", column: "customerId", references: "customers", optional: true },
  { table: "voucherUsages", column: "orderId", references: "orders" },
  { table: "shippingServices", column: "courierId", references: "shippingCouriers" },
  { table: "shippingRates", column: "serviceId", references: "shippingServices" },
  { table: "shipments", column: "orderId", references: "orders" },
  { table: "shipmentTrackingHistories", column: "shipmentId", references: "shipments" },
  { table: "pageSections", column: "pageId", references: "pages" },
  { table: "pageSections", column: "mediaAssetId", references: "mediaAssets", optional: true },
  { table: "navigationItems", column: "menuId", references: "navigationMenus" },
  { table: "navigationItems", column: "parentId", references: "navigationItems", optional: true },
  { table: "digitalProductFiles", column: "productId", references: "products" },
  { table: "digitalProductLicenses", column: "productId", references: "products" },
  { table: "digitalProductLicenses", column: "customerId", references: "customers" },
  { table: "digitalProductLicenses", column: "orderId", references: "orders" },
  { table: "digitalProductDownloads", column: "licenseId", references: "digitalProductLicenses" },
  { table: "digitalProductDownloads", column: "fileId", references: "digitalProductFiles" },
  { table: "reviews", column: "productId", references: "products" },
  { table: "reviews", column: "customerId", references: "customers" },
  { table: "orderRatings", column: "orderId", references: "orders" },
];

type TableName = typeof directTableNames[number] | typeof childRelations[number]["table"];
type BackupTables = Record<TableName, Record<string, unknown>[]>;

function chunks<T>(items: T[], size = 1000): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size));
  return result;
}

function getTable(name: string): any {
  return (schema as unknown as Record<string, unknown>)[name] as any;
}

const secretFieldPattern = /(secret|token|password|private.?key|api.?key|access.?key|server.?key|client.?key|credential|webhook.?key|authorization)/i;

function containsSecretField(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsSecretField);
  if (!value || typeof value !== "object") return false;
  return Object.entries(value as Record<string, unknown>).some(([key, nested]) => secretFieldPattern.test(key) || containsSecretField(nested));
}

function omitSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(omitSecrets);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (secretFieldPattern.test(key)) continue;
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
  if (tableName === "paymentTransactions") {
    return rows.map((row) => ({ ...row, rawResponse: omitSecrets(row.rawResponse ?? {}) }));
  }
  return rows;
}

export async function createStoreBackup(store: { id: string; slug: string; name: string }) {
  const tables = {} as BackupTables;
  const storeTable = getTable("stores");
  const storeColumns = getTableColumns(storeTable);
  const [storeDetails] = await db.select({ defaultCurrency: storeColumns.defaultCurrency, timezone: storeColumns.timezone })
    .from(storeTable).where(eq(storeColumns.id, store.id)).limit(1);
  if (!storeDetails) throw new Error("Store metadata is unavailable.");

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
    const rows: Record<string, unknown>[] = [];
    for (const parentIdChunk of chunks(parentIds)) {
      const part = await db.select().from(childTable).where(inArray(childColumn, parentIdChunk));
      rows.push(...part as Record<string, unknown>[]);
    }
    tables[relation.table] = sanitizeRows(relation.table, rows);
  }

  return {
    format: "costa-commerce-store-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    store: { slug: store.slug, name: store.name, defaultCurrency: storeDetails.defaultCurrency, timezone: storeDetails.timezone },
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

function validateRows(payload: any): asserts payload is { format: string; version: number; store: { slug: string; name: string; defaultCurrency: string; timezone: string }; tables: BackupTables } {
  if (!payload || payload.format !== "costa-commerce-store-backup" || payload.version !== 1) {
    throw new Error("Format backup tidak dikenali atau versinya tidak didukung.");
  }
  if (!payload.store || typeof payload.store.slug !== "string" || typeof payload.store.name !== "string" || typeof payload.store.defaultCurrency !== "string" || typeof payload.store.timezone !== "string" || !payload.tables || typeof payload.tables !== "object") {
    throw new Error("Struktur file backup tidak lengkap.");
  }

  const expectedNames: TableName[] = [...directTableNames, ...childRelations.map((relation) => relation.table)];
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

  const idSets = new Map<string, Set<string>>();
  for (const name of expectedNames) {
    const ids = payload.tables[name].map((row: Record<string, unknown>) => row.id);
    if (ids.some((id: unknown) => typeof id !== "string")) {
      throw new Error(`Ada ID data yang tidak valid pada tabel ${name}.`);
    }
    if (new Set(ids).size !== ids.length) {
      throw new Error(`Ditemukan ID duplikat pada tabel ${name}.`);
    }
    idSets.set(name, new Set(ids as string[]));
  }

  for (const relation of foreignKeyRelations) {
    const referencedIds = idSets.get(relation.references);
    for (const row of payload.tables[relation.table as TableName]) {
      const value = row[relation.column];
      if ((value === null || value === undefined) && relation.optional) continue;
      if (typeof value !== "string" || !referencedIds?.has(value)) {
        throw new Error(`Referensi ${relation.column} pada tabel ${relation.table} tidak cocok dengan data backup.`);
      }
    }
  }
}

export async function restoreStoreBackup(payload: unknown, store: { id: string; slug: string }) {
  validateRows(payload);
  if (payload.store.slug !== store.slug) {
    throw new Error("Backup ini berasal dari store yang berbeda. Restore hanya diizinkan ke store dengan slug yang sama.");
  }

  const allTableNames: TableName[] = [...directTableNames, ...childRelations.map((relation) => relation.table)];
  const totalRows = allTableNames.reduce((sum, name) => sum + payload.tables[name].length, 0);

  await db.transaction(async (tx) => {
    const storeTable = getTable("stores");
    const storeColumns = getTableColumns(storeTable);
    await tx.update(storeTable).set({ name: payload.store.name, defaultCurrency: payload.store.defaultCurrency, timezone: payload.store.timezone, updatedAt: new Date() })
      .where(eq(storeColumns.id, store.id));

    const userIds = payload.tables.customers
      .map((row) => row.userId)
      .filter((id): id is string => typeof id === "string");
    const userTable = getTable("users");
    const existingUserRows: { id: string }[] = [];
    for (const userIdChunk of chunks(userIds)) {
      const part = await tx.select({ id: userTable.id }).from(userTable).where(inArray(userTable.id, userIdChunk));
      existingUserRows.push(...part);
    }
    const existingUserIds = new Set(existingUserRows.map((row) => row.id));

    for (const relation of deleteChildRelations) {
      const parent = getTable(relation.parent);
      const parentColumns = getTableColumns(parent);
      const parentRows = await tx.select({ id: parentColumns.id }).from(parent).where(eq(parentColumns.storeId, store.id));
      const ids = parentRows.map((row: { id: string }) => row.id);
      if (ids.length) {
        const child = getTable(relation.table);
        const childColumn = getTableColumns(child)[relation.foreignKey];
        for (const idChunk of chunks(ids)) {
          await tx.delete(child).where(inArray(childColumn, idChunk));
        }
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
      if (tableName === "categories" || tableName === "navigationItems") {
        const pending = new Map<string, Record<string, unknown>>(rows.map((row) => [String(row.id), row] as const));
        const inserted = new Set<string>();
        while (pending.size) {
          const ready = [...pending.values()].filter((row) => {
            const parentId = row.parentId;
            return parentId === null || parentId === undefined || inserted.has(String(parentId));
          });
          if (!ready.length) throw new Error(`Relasi parent pada tabel ${tableName} membentuk siklus atau tidak valid.`);
          for (const batch of chunks(ready, 250)) {
            await tx.insert(table).values(batch as any);
          }
          for (const row of ready) {
            const id = String(row.id);
            inserted.add(id);
            pending.delete(id);
          }
        }
      } else {
        for (const batch of chunks(rows, 250)) {
          await tx.insert(table).values(batch as any);
        }
      }
    }
  });

  return { totalRows };
}
