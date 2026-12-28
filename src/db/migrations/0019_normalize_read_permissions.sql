-- Normalize duplicate *.view read permissions into the canonical *.read permissions.
-- Preserve every existing role grant before removing the legacy catalogue rows.

INSERT INTO "CORE_Permissions" ("code", "name", "module")
VALUES
  ('help.read', 'Lihat Help', 'Help'),
  ('roles.read', 'Lihat Roles & Permissions', 'Roles & Permissions')
ON CONFLICT ("code") DO NOTHING;

WITH permission_aliases(old_code, canonical_code) AS (
  VALUES
    ('overview.view', 'dashboard.read'),
    ('products.view', 'products.read'),
    ('categories.view', 'categories.read'),
    ('orders.view', 'orders.read'),
    ('customers.view', 'customers.read'),
    ('payments.view', 'payments.read'),
    ('vouchers.view', 'vouchers.read'),
    ('analytics.view', 'analytics.read'),
    ('articles.view', 'articles.read'),
    ('reviews.view', 'reviews.read'),
    ('notifications.view', 'notifications.read'),
    ('settings.view', 'settings.read'),
    ('backup.view', 'backup.read'),
    ('help.view', 'help.read'),
    ('roles.view', 'roles.read')
),
grant_migration AS (
  INSERT INTO "CORE_RolePermissions" ("role_id", "permission_id")
  SELECT old_grant."role_id", canonical_permission."id"
  FROM permission_aliases alias
  JOIN "CORE_Permissions" old_permission
    ON old_permission."code" = alias.old_code
  JOIN "CORE_RolePermissions" old_grant
    ON old_grant."permission_id" = old_permission."id"
  JOIN "CORE_Permissions" canonical_permission
    ON canonical_permission."code" = alias.canonical_code
  ON CONFLICT ("role_id", "permission_id") DO NOTHING
  RETURNING "id"
)
DELETE FROM "CORE_Permissions" old_permission
USING permission_aliases alias
WHERE old_permission."code" = alias.old_code;
