-- CMS uses the existing articles CRUD permissions; remove the redundant aggregate permission.
DELETE FROM "CORE_RolePermissions"
WHERE "permission_id" IN (
  SELECT "id" FROM "CORE_Permissions" WHERE "code" = 'cms.manage'
);

DELETE FROM "CORE_Permissions" WHERE "code" = 'cms.manage';
