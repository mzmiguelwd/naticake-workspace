-- This is an empty migration.

ALTER TABLE "orders" DROP CONSTRAINT "orders_paid_requires_paidat";

ALTER TABLE "orders"
ADD CONSTRAINT "orders_paid_requires_paidat"
CHECK ("status" <> 'PAID' OR "paidAt" IS NOT NULL);