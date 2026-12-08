-- Operational views: each role keeps only its own screen but can run the whole order cycle there.
-- kds:view opens Cocina (orders:advance_kitchen no longer does), so the cashier can start and
-- finish orders from Caja without seeing Cocina, and Cocina can deliver and notify customers.
-- Data-only migration: the seed never rewrites editable roles, so existing databases need it.

INSERT INTO "permissions" ("key", "description")
VALUES ('kds:view', 'Ver la pantalla de cocina')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionKey")
SELECT r."id", grant_row."permissionKey"
FROM "roles" r
JOIN (
  VALUES
    ('Kitchen', 'kds:view'),
    ('Kitchen', 'orders:deliver'),
    ('Cashier', 'orders:advance_kitchen'),
    ('Dev', 'kds:view')
) AS grant_row ("roleName", "permissionKey") ON grant_row."roleName" = r."name"
JOIN "permissions" p ON p."key" = grant_row."permissionKey"
ON CONFLICT ("roleId", "permissionKey") DO NOTHING;
