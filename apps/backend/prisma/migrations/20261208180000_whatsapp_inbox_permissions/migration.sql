-- WhatsApp inbox (Caja → Chats tab, Cocina → Chats button): Cashier, Kitchen and Dev read and
-- answer conversations handed to a person. The seed never rewrites editable roles, so existing
-- databases need this grant. Data-only migration.

INSERT INTO "permissions" ("key", "description")
VALUES
  ('chats:view', 'Ver conversaciones de WhatsApp'),
  ('chats:handoff', 'Atender conversaciones de WhatsApp')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionKey")
SELECT r."id", p."key"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" IN ('Cashier', 'Kitchen', 'Dev')
  AND p."key" IN ('chats:view', 'chats:handoff')
ON CONFLICT ("roleId", "permissionKey") DO NOTHING;
