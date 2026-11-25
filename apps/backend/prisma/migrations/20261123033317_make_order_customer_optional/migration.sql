-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_customerPhone_fkey";

-- AlterTable
ALTER TABLE "orders" ALTER COLUMN "customerPhone" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customerPhone_fkey" FOREIGN KEY ("customerPhone") REFERENCES "customers"("phone") ON DELETE SET NULL ON UPDATE CASCADE;
