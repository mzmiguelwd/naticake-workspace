/*
  Warnings:

  - The values [PENDING_PAYMENT,PAID,PARTIALLY_PAID] on the enum `OrderStatus` will be removed. If these variants are still used in the database, this will fail.
  - Made the column `location` on table `events` required. This step will fail if there are existing NULL values in that column.

*/
-- Drop objects that depended on the old OrderStatus enum values
ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_paid_requires_paidat";
DROP INDEX IF EXISTS "orders_kds_idx";

-- CreateEnum
CREATE TYPE "OrderPaymentStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID');

-- AlterEnum
BEGIN;
CREATE TYPE "OrderStatus_new" AS ENUM ('PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED', 'CANCELLED');
ALTER TABLE "public"."orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "status" TYPE "OrderStatus_new" USING ("status"::text::"OrderStatus_new");
ALTER TABLE "order_status_history" ALTER COLUMN "fromStatus" TYPE "OrderStatus_new" USING ("fromStatus"::text::"OrderStatus_new");
ALTER TABLE "order_status_history" ALTER COLUMN "toStatus" TYPE "OrderStatus_new" USING ("toStatus"::text::"OrderStatus_new");
ALTER TYPE "OrderStatus" RENAME TO "OrderStatus_old";
ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";
DROP TYPE "public"."OrderStatus_old";
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- DropIndex
DROP INDEX "orders_eventId_idx";

-- AlterTable
ALTER TABLE "events" ALTER COLUMN "location" SET NOT NULL;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "paymentStatus" "OrderPaymentStatus" NOT NULL DEFAULT 'UNPAID',
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- Recreate constraint against the new paymentStatus column
ALTER TABLE "orders"
ADD CONSTRAINT "orders_paid_requires_paidat"
CHECK ("paymentStatus" <> 'PAID' OR "paidAt" IS NOT NULL);

-- Recreate KDS partial index with the new operational status
CREATE INDEX "orders_kds_idx" ON "orders" ("scheduledFor")
  WHERE status IN ('PENDING', 'IN_PREPARATION') AND "isTest" = false;

-- CreateIndex
CREATE INDEX "orders_eventId_paymentStatus_idx" ON "orders"("eventId", "paymentStatus");