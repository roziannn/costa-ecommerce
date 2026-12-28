-- Complete permission catalogue matching every admin sidebar menu.
INSERT INTO "CORE_Permissions" ("code", "name", "module")
VALUES
  ('overview.view', 'Lihat Overview', 'Overview'),
  ('products.view', 'Lihat Products', 'Products'),
  ('products.create', 'Tambah Products', 'Products'),
  ('products.update', 'Ubah Products', 'Products'),
  ('products.delete', 'Hapus Products', 'Products'),
  ('categories.view', 'Lihat Categories', 'Categories'),
  ('categories.create', 'Tambah Categories', 'Categories'),
  ('categories.update', 'Ubah Categories', 'Categories'),
  ('categories.delete', 'Hapus Categories', 'Categories'),
  ('orders.view', 'Lihat Orders', 'Orders'),
  ('orders.update', 'Ubah Orders', 'Orders'),
  ('orders.cancel', 'Batalkan Orders', 'Orders'),
  ('orders.refund', 'Proses refund Orders', 'Orders'),
  ('notifications.view', 'Lihat Notifications', 'Notifications'),
  ('notifications.update', 'Ubah Notifications', 'Notifications'),
  ('customers.view', 'Lihat Customers', 'Customers'),
  ('customers.update', 'Ubah Customers', 'Customers'),
  ('payments.view', 'Lihat Payments', 'Payments'),
  ('payments.update', 'Ubah Payments', 'Payments'),
  ('payments.refund', 'Proses refund Payments', 'Payments'),
  ('vouchers.view', 'Lihat Vouchers', 'Vouchers'),
  ('vouchers.create', 'Tambah Vouchers', 'Vouchers'),
  ('vouchers.update', 'Ubah Vouchers', 'Vouchers'),
  ('vouchers.delete', 'Hapus Vouchers', 'Vouchers'),
  ('analytics.view', 'Lihat Analytics', 'Analytics'),
  ('analytics.export', 'Export Analytics', 'Analytics'),
  ('articles.view', 'Lihat Articles', 'Articles'),
  ('articles.create', 'Tambah Articles', 'Articles'),
  ('articles.update', 'Ubah Articles', 'Articles'),
  ('articles.delete', 'Hapus Articles', 'Articles'),
  ('reviews.view', 'Lihat Reviews', 'Reviews'),
  ('reviews.update', 'Ubah Reviews', 'Reviews'),
  ('reviews.delete', 'Hapus Reviews', 'Reviews'),
  ('help.view', 'Lihat Help', 'Help'),
  ('settings.view', 'Lihat Settings', 'Settings'),
  ('settings.update', 'Ubah Settings', 'Settings'),
  ('roles.view', 'Lihat Roles & Permissions', 'Roles & Permissions'),
  ('roles.create', 'Tambah Roles & Permissions', 'Roles & Permissions'),
  ('roles.update', 'Ubah Roles & Permissions', 'Roles & Permissions'),
  ('roles.delete', 'Hapus Roles & Permissions', 'Roles & Permissions'),
  ('backup.view', 'Lihat Backup & Restore', 'Backup & Restore'),
  ('backup.create', 'Tambah Backup & Restore', 'Backup & Restore'),
  ('backup.restore', 'Restore Backup & Restore', 'Backup & Restore')
ON CONFLICT ("code") DO UPDATE
SET "name" = EXCLUDED."name", "module" = EXCLUDED."module", "updated_at" = now();

-- Keep the primary store administrator fully provisioned.
INSERT INTO "CORE_RolePermissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "CORE_Roles" r
CROSS JOIN "CORE_Permissions" p
WHERE r."code" = 'store_admin' AND r."store_id" IS NOT NULL
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
