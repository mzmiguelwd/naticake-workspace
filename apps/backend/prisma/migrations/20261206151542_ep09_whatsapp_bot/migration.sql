-- CreateEnum
CREATE TYPE "ChatSessionStatus" AS ENUM ('ACTIVE', 'HANDOFF', 'CLOSED');

-- CreateEnum
CREATE TYPE "ChatMessageRole" AS ENUM ('USER', 'ASSISTANT', 'TOOL', 'SYSTEM');

-- CreateEnum
CREATE TYPE "PaymentLinkStatus" AS ENUM ('ACTIVE', 'PAID', 'EXPIRED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'PAYMENT_GATEWAY';

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "chatSessionId" TEXT;

-- CreateTable
CREATE TABLE "chat_sessions" (
    "id" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "status" "ChatSessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "context" JSONB NOT NULL DEFAULT '{}',
    "lastCustomerMessageAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "handoffAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" "ChatMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "waMessageId" TEXT,
    "mediaType" TEXT,
    "mediaId" TEXT,
    "toolName" TEXT,
    "tokensUsed" INTEGER,
    "sentById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_links" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "provider" VARCHAR(20) NOT NULL,
    "providerLinkId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "PaymentLinkStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "providerTransactionId" TEXT,
    "paidAt" TIMESTAMP(3),
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_hours" (
    "weekday" INTEGER NOT NULL,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "opensAtMinute" INTEGER NOT NULL DEFAULT 720,
    "closesAtMinute" INTEGER NOT NULL DEFAULT 1080,

    CONSTRAINT "business_hours_pkey" PRIMARY KEY ("weekday")
);

-- CreateTable
CREATE TABLE "business_hours_exceptions" (
    "date" DATE NOT NULL,
    "isOpen" BOOLEAN NOT NULL,
    "opensAtMinute" INTEGER,
    "closesAtMinute" INTEGER,
    "note" VARCHAR(120),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_hours_exceptions_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "business_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "botEnabled" BOOLEAN NOT NULL DEFAULT true,
    "paymentLinkTtlMinutes" INTEGER NOT NULL DEFAULT 60,
    "deliveryPolicyText" VARCHAR(300) NOT NULL DEFAULT 'El domicilio lo pagas al recibir, según la tarifa de la app de transporte.',
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "chat_sessions_customerPhone_status_idx" ON "chat_sessions"("customerPhone", "status");

-- CreateIndex
CREATE INDEX "chat_sessions_status_expiresAt_idx" ON "chat_sessions"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "chat_sessions_isTest_status_idx" ON "chat_sessions"("isTest", "status");

-- CreateIndex
CREATE UNIQUE INDEX "chat_messages_waMessageId_key" ON "chat_messages"("waMessageId");

-- CreateIndex
CREATE INDEX "chat_messages_sessionId_createdAt_idx" ON "chat_messages"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "chat_messages_sentById_idx" ON "chat_messages"("sentById");

-- CreateIndex
CREATE UNIQUE INDEX "payment_links_providerLinkId_key" ON "payment_links"("providerLinkId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_links_providerTransactionId_key" ON "payment_links"("providerTransactionId");

-- CreateIndex
CREATE INDEX "payment_links_orderId_status_idx" ON "payment_links"("orderId", "status");

-- CreateIndex
CREATE INDEX "payment_links_status_expiresAt_idx" ON "payment_links"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "orders_chatSessionId_idx" ON "orders"("chatSessionId");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_chatSessionId_fkey" FOREIGN KEY ("chatSessionId") REFERENCES "chat_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_customerPhone_fkey" FOREIGN KEY ("customerPhone") REFERENCES "customers"("phone") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "chat_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_links" ADD CONSTRAINT "payment_links_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- EP-09 (WhatsApp bot, online payments, business settings):
-- rules Prisma cannot express. Appended by hand to the end of the
-- generated migration "ep09_whatsapp_bot". Keep this file as the reference copy.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Check constraints
-- ------------------------------------------------------------

ALTER TABLE "payment_links" ADD CONSTRAINT "payment_links_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "payment_links" ADD CONSTRAINT "payment_links_paid_requires_data"
  CHECK ("status" <> 'PAID' OR ("paidAt" IS NOT NULL AND "providerTransactionId" IS NOT NULL));

ALTER TABLE "business_hours" ADD CONSTRAINT "business_hours_weekday_valid"
  CHECK ("weekday" BETWEEN 0 AND 6);

ALTER TABLE "business_hours" ADD CONSTRAINT "business_hours_range_valid"
  CHECK ("opensAtMinute" >= 0 AND "closesAtMinute" <= 1440 AND "opensAtMinute" < "closesAtMinute");

ALTER TABLE "business_hours_exceptions" ADD CONSTRAINT "business_hours_exceptions_range_valid"
  CHECK (
    "isOpen" = false
    OR (
      "opensAtMinute" IS NOT NULL
      AND "closesAtMinute" IS NOT NULL
      AND "opensAtMinute" >= 0
      AND "closesAtMinute" <= 1440
      AND "opensAtMinute" < "closesAtMinute"
    )
  );

ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_singleton"
  CHECK ("id" = 1);

ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_ttl_valid"
  CHECK ("paymentLinkTtlMinutes" BETWEEN 10 AND 1440);

-- ------------------------------------------------------------
-- 2. isTest consistency triggers
-- ------------------------------------------------------------

-- chat_sessions.isTest must match customers.isTest (same rule as orders).
CREATE OR REPLACE FUNCTION public.enforce_chat_session_customer_test_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  customer_is_test boolean;
BEGIN
  SELECT "isTest" INTO customer_is_test FROM customers WHERE phone = NEW."customerPhone";
  IF NOT FOUND THEN
    RETURN NEW; -- the foreign key raises 23503
  END IF;

  IF customer_is_test IS DISTINCT FROM NEW."isTest" THEN
    RAISE EXCEPTION 'chat_sessions.isTest (%) must match customers.isTest (%) of customer %',
      NEW."isTest", customer_is_test, NEW."customerPhone"
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "chat_sessions_test_flag_matches_customer"
  BEFORE INSERT OR UPDATE OF "isTest", "customerPhone" ON "chat_sessions"
  FOR EACH ROW EXECUTE FUNCTION public.enforce_chat_session_customer_test_flag();

-- payment_links.isTest must match orders.isTest.
CREATE OR REPLACE FUNCTION public.enforce_payment_link_order_test_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  order_is_test boolean;
BEGIN
  SELECT "isTest" INTO order_is_test FROM orders WHERE id = NEW."orderId";
  IF NOT FOUND THEN
    RETURN NEW; -- the foreign key raises 23503
  END IF;

  IF order_is_test IS DISTINCT FROM NEW."isTest" THEN
    RAISE EXCEPTION 'payment_links.isTest (%) must match orders.isTest (%) of order %',
      NEW."isTest", order_is_test, NEW."orderId"
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "payment_links_test_flag_matches_order"
  BEFORE INSERT OR UPDATE OF "isTest", "orderId" ON "payment_links"
  FOR EACH ROW EXECUTE FUNCTION public.enforce_payment_link_order_test_flag();

-- ------------------------------------------------------------
-- 3. Partial indexes
-- ------------------------------------------------------------

-- At most one open (ACTIVE or HANDOFF) session per customer.
CREATE UNIQUE INDEX "chat_sessions_one_open_per_customer"
  ON "chat_sessions" ("customerPhone")
  WHERE "status" IN ('ACTIVE', 'HANDOFF');

-- At most one ACTIVE payment link per order.
CREATE UNIQUE INDEX "payment_links_one_active_per_order"
  ON "payment_links" ("orderId")
  WHERE "status" = 'ACTIVE';

-- ------------------------------------------------------------
-- 4. Default data (idempotent)
-- ------------------------------------------------------------

-- Base schedule: Monday-Saturday 12:00-18:00, Sunday closed. Editable from the app.
INSERT INTO "business_hours" ("weekday", "isOpen", "opensAtMinute", "closesAtMinute") VALUES
  (0, false, 720, 1080),
  (1, true,  720, 1080),
  (2, true,  720, 1080),
  (3, true,  720, 1080),
  (4, true,  720, 1080),
  (5, true,  720, 1080),
  (6, true,  720, 1080)
ON CONFLICT ("weekday") DO NOTHING;

INSERT INTO "business_settings" ("id", "updatedAt") VALUES (1, now())
ON CONFLICT ("id") DO NOTHING;

-- ------------------------------------------------------------
-- 5. Row Level Security (Supabase / PostgREST): closed API, backend unaffected
-- ------------------------------------------------------------

ALTER TABLE "chat_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "chat_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payment_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "business_hours" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "business_hours_exceptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "business_settings" ENABLE ROW LEVEL SECURITY;
