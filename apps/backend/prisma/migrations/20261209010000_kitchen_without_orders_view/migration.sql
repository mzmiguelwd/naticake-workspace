-- The kitchen API now requires kds:view (the permission of the Cocina screen), so Kitchen no
-- longer needs orders:view, which also opened the order list API (admin only in the UI).
-- Data-only migration: the seed never rewrites editable roles, so existing databases need it.
-- An Admin can grant it back from the roles screen if a shop ever needs it.

DELETE FROM "role_permissions" rp
USING "roles" r
WHERE rp."roleId" = r."id"
  AND r."name" = 'Kitchen'
  AND rp."permissionKey" = 'orders:view';
