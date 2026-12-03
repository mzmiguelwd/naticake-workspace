-- CreateEnum
CREATE TYPE "CustomerAuditAction" AS ENUM ('PROFILE_UPDATED', 'PHONE_CHANGED');

-- CreateTable
CREATE TABLE "customer_audit_logs" (
    "id" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "action" "CustomerAuditAction" NOT NULL,
    "reason" VARCHAR(300),
    "changes" JSONB NOT NULL,
    "changedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_audit_logs_customerPhone_createdAt_idx" ON "customer_audit_logs"("customerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "customer_audit_logs_changedById_idx" ON "customer_audit_logs"("changedById");

-- AddForeignKey
ALTER TABLE "customer_audit_logs" ADD CONSTRAINT "customer_audit_logs_customerPhone_fkey" FOREIGN KEY ("customerPhone") REFERENCES "customers"("phone") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_audit_logs" ADD CONSTRAINT "customer_audit_logs_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
