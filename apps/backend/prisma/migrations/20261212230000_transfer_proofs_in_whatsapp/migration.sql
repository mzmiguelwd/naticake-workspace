-- Transfer proofs stay in WhatsApp: the payment keeps the WhatsApp media id and staff open the
-- file through the API when they need it. Nothing is copied to the app's storage.
ALTER TABLE "payments" RENAME COLUMN "proofUrl" TO "proofMediaId";

-- Whoever answers WhatsApp chats verifies the transfers there, the kitchen included, without
-- getting the counter's payment permissions. The seed never rewrites editable roles, so existing
-- databases need this grant. An Admin can take it away per role.
INSERT INTO "permissions" ("key", "description")
VALUES ('transfers:verify', 'Verificar transferencias de WhatsApp')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionKey")
SELECT r."id", 'transfers:verify'
FROM "roles" r
WHERE r."name" IN ('Cashier', 'Kitchen', 'Dev')
ON CONFLICT ("roleId", "permissionKey") DO NOTHING;
