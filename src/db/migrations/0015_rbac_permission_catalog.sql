INSERT INTO "CORE_Permissions" ("code", "name", "module")
VALUES
  ('dashboard.read', 'Lihat dashboard', 'Dashboard'),
  ('products.read', 'Lihat produk', 'Produk'),
  ('products.create', 'Tambah produk', 'Produk'),
  ('products.update', 'Ubah produk', 'Produk'),
  ('products.delete', 'Hapus produk', 'Produk'),
  ('categories.read', 'Lihat kategori', 'Kategori'),
  ('categories.create', 'Tambah kategori', 'Kategori'),
  ('categories.update', 'Ubah kategori', 'Kategori'),
  ('categories.delete', 'Hapus kategori', 'Kategori'),
  ('orders.read', 'Lihat pesanan', 'Pesanan'),
  ('orders.update', 'Ubah status pesanan', 'Pesanan'),
  ('customers.read', 'Lihat pelanggan', 'Pelanggan'),
  ('customers.update', 'Ubah pelanggan', 'Pelanggan'),
  ('payments.read', 'Lihat pembayaran', 'Pembayaran'),
  ('payments.update', 'Kelola pembayaran', 'Pembayaran'),
  ('analytics.read', 'Lihat analytics', 'Analytics'),
  ('articles.read', 'Lihat artikel', 'Artikel'),
  ('articles.create', 'Tambah artikel', 'Artikel'),
  ('articles.update', 'Ubah artikel', 'Artikel'),
  ('articles.delete', 'Hapus artikel', 'Artikel'),
  ('reviews.read', 'Lihat ulasan', 'Ulasan'),
  ('reviews.update', 'Moderasi ulasan', 'Ulasan'),
  ('vouchers.read', 'Lihat voucher', 'Voucher'),
  ('vouchers.create', 'Tambah voucher', 'Voucher'),
  ('vouchers.update', 'Ubah voucher', 'Voucher'),
  ('vouchers.delete', 'Hapus voucher', 'Voucher'),
  ('notifications.read', 'Lihat notifikasi', 'Notifikasi'),
  ('notifications.update', 'Kelola notifikasi', 'Notifikasi'),
  ('settings.read', 'Lihat settings', 'Settings'),
  ('settings.update', 'Ubah settings', 'Settings'),
  ('backup.read', 'Lihat backup', 'Backup & Restore'),
  ('backup.update', 'Jalankan backup dan restore', 'Backup & Restore'),
  ('roles.read', 'Lihat role', 'Manajemen akses'),
  ('roles.update', 'Kelola role dan permission', 'Manajemen akses')
ON CONFLICT ("code") DO UPDATE
SET "name" = EXCLUDED."name", "module" = EXCLUDED."module", "updated_at" = now();

-- Native store admins retain full access to the permission catalogue.
INSERT INTO "CORE_RolePermissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "CORE_Roles" r
CROSS JOIN "CORE_Permissions" p
WHERE r."code" = 'store_admin'
  AND r."store_id" IS NOT NULL
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
