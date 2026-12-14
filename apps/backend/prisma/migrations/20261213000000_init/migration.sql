-- Naticake initial schema: every table, index and rule as of the first production release.
-- Generated tables, indexes and foreign keys first (Prisma), then the rules Prisma cannot
-- express. Roles, permissions and the first Admin come from the seed (npm run db:seed), not
-- from here. From now on, every change is a new migration that stays compatible with the
-- previous version of the code (add before you remove).

-- CreateEnum
CREATE TYPE "SystemRole" AS ENUM ('ADMIN', 'DEV');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OrderPaymentStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('ACTIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "DeliveryMethod" AS ENUM ('PICKUP', 'DELIVERY');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('UNSPECIFIED', 'BANK_TRANSFER', 'CARD', 'CASH', 'PAYMENT_GATEWAY');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('WHATSAPP', 'POS');

-- CreateEnum
CREATE TYPE "OrderAuditAction" AS ENUM ('DETAILS_UPDATED', 'ITEMS_UPDATED', 'PAYMENT_VOIDED');

-- CreateEnum
CREATE TYPE "CustomerAuditAction" AS ENUM ('PROFILE_UPDATED', 'PHONE_CHANGED');

-- CreateEnum
CREATE TYPE "ChatSessionStatus" AS ENUM ('ACTIVE', 'HANDOFF', 'CLOSED');

-- CreateEnum
CREATE TYPE "ChatMessageRole" AS ENUM ('USER', 'ASSISTANT', 'TOOL', 'SYSTEM');

-- CreateEnum
CREATE TYPE "PaymentLinkStatus" AS ENUM ('ACTIVE', 'PAID', 'EXPIRED', 'CANCELLED');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "systemRole" "SystemRole",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "roleId" TEXT NOT NULL,
    "permissionKey" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("roleId","permissionKey")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "replacedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_phones" (
    "phone" TEXT NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_phones_pkey" PRIMARY KEY ("phone")
);

-- CreateTable
CREATE TABLE "customers" (
    "phone" TEXT NOT NULL,
    "name" TEXT,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "firstOrderAt" TIMESTAMP(3),
    "lastOrderAt" TIMESTAMP(3),
    "totalOrders" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("phone")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "imageUrl" TEXT,
    "prepTimeMinutes" INTEGER NOT NULL DEFAULT 40,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "availableOnWhatsApp" BOOLEAN NOT NULL DEFAULT true,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "categoryId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "location" VARCHAR(200) NOT NULL,
    "notes" VARCHAR(500),
    "imageUrl" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "combos" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(200),
    "discountAmount" DECIMAL(12,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "combos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "orderNumber" SERIAL NOT NULL,
    "customerPhone" TEXT,
    "eventId" TEXT,
    "createdById" TEXT,
    "chatSessionId" TEXT,
    "source" "OrderSource" NOT NULL,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "isBulkEntry" BOOLEAN NOT NULL DEFAULT false,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "paymentStatus" "OrderPaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "deliveryMethod" "DeliveryMethod" NOT NULL,
    "deliveryAddress" TEXT,
    "deliveryNotes" TEXT,
    "deliveryFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "discountReason" VARCHAR(200),
    "total" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "preparationStartedAt" TIMESTAMP(3),
    "readyAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "readyNotifiedAt" TIMESTAMP(3),
    "paymentDueAt" TIMESTAMP(3),
    "paymentReminderSentAt" TIMESTAMP(3),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "lineTotal" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_combos" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "comboId" TEXT,
    "comboName" VARCHAR(80) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitDiscount" DECIMAL(12,2) NOT NULL,
    "totalDiscount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "order_combos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_discounts" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "reason" VARCHAR(200) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "order_discounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount" DECIMAL(12,2) NOT NULL,
    "reference" TEXT,
    "proofMediaId" TEXT,
    "rejectionReason" TEXT,
    "confirmedById" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "voidedById" TEXT,
    "voidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "fromStatus" "OrderStatus",
    "toStatus" "OrderStatus" NOT NULL,
    "reason" TEXT,
    "changedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_audit_logs" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "action" "OrderAuditAction" NOT NULL,
    "reason" TEXT,
    "changes" JSONB NOT NULL,
    "changedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_audit_logs_pkey" PRIMARY KEY ("id")
);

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
    "paymentWindowMinutes" INTEGER NOT NULL DEFAULT 60,
    "deliveryPolicyText" VARCHAR(300) NOT NULL DEFAULT 'El domicilio lo pagas al recibir, según la tarifa de la app de transporte.',
    "transferInstructions" VARCHAR(500),
    "fortuneNotes" TEXT[] DEFAULT ARRAY['Hoy la tentación gana.', 'Un antojo a tiempo alegra el día.', 'Se vale pedir dos.', 'Tu yo de mañana te lo agradecerá.', 'Compartir es opcional.']::TEXT[],
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" VARCHAR(200),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "roles_systemRole_key" ON "roles"("systemRole");

-- CreateIndex
CREATE INDEX "role_permissions_permissionKey_idx" ON "role_permissions"("permissionKey");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_roleId_idx" ON "users"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");

-- CreateIndex
CREATE INDEX "refresh_tokens_expiresAt_idx" ON "refresh_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "customers_isTest_idx" ON "customers"("isTest");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE INDEX "products_categoryId_isActive_idx" ON "products"("categoryId", "isActive");

-- CreateIndex
CREATE INDEX "products_tags_idx" ON "products" USING GIN ("tags");

-- CreateIndex
CREATE INDEX "events_status_startsAt_endsAt_idx" ON "events"("status", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "combos_isActive_idx" ON "combos"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "orders_orderNumber_key" ON "orders"("orderNumber");

-- CreateIndex
CREATE INDEX "orders_isTest_status_scheduledFor_idx" ON "orders"("isTest", "status", "scheduledFor");

-- CreateIndex
CREATE INDEX "orders_customerPhone_createdAt_idx" ON "orders"("customerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "orders_eventId_paymentStatus_idx" ON "orders"("eventId", "paymentStatus");

-- CreateIndex
CREATE INDEX "orders_createdById_idx" ON "orders"("createdById");

-- CreateIndex
CREATE INDEX "order_items_productId_idx" ON "order_items"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_orderId_productId_key" ON "order_items"("orderId", "productId");

-- CreateIndex
CREATE INDEX "order_combos_comboId_idx" ON "order_combos"("comboId");

-- CreateIndex
CREATE UNIQUE INDEX "order_combos_orderId_comboId_key" ON "order_combos"("orderId", "comboId");

-- CreateIndex
CREATE INDEX "order_discounts_orderId_idx" ON "order_discounts"("orderId");

-- CreateIndex
CREATE INDEX "order_discounts_reason_idx" ON "order_discounts"("reason");

-- CreateIndex
CREATE INDEX "payments_orderId_status_idx" ON "payments"("orderId", "status");

-- CreateIndex
CREATE INDEX "payments_confirmedById_idx" ON "payments"("confirmedById");

-- CreateIndex
CREATE INDEX "payments_voidedById_idx" ON "payments"("voidedById");

-- CreateIndex
CREATE INDEX "order_status_history_orderId_createdAt_idx" ON "order_status_history"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "order_status_history_changedById_idx" ON "order_status_history"("changedById");

-- CreateIndex
CREATE INDEX "order_audit_logs_orderId_createdAt_idx" ON "order_audit_logs"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "order_audit_logs_changedById_idx" ON "order_audit_logs"("changedById");

-- CreateIndex
CREATE INDEX "customer_audit_logs_customerPhone_createdAt_idx" ON "customer_audit_logs"("customerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "customer_audit_logs_changedById_idx" ON "customer_audit_logs"("changedById");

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

-- CreateIndex
CREATE INDEX "orders_paymentStatus_paymentDueAt_idx" ON "orders"("paymentStatus", "paymentDueAt");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_userId_idx" ON "push_subscriptions"("userId");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permissionKey_fkey" FOREIGN KEY ("permissionKey") REFERENCES "permissions"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customerPhone_fkey" FOREIGN KEY ("customerPhone") REFERENCES "customers"("phone") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_combos" ADD CONSTRAINT "order_combos_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_combos" ADD CONSTRAINT "order_combos_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "combos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_discounts" ADD CONSTRAINT "order_discounts_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_audit_logs" ADD CONSTRAINT "order_audit_logs_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_audit_logs" ADD CONSTRAINT "order_audit_logs_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_audit_logs" ADD CONSTRAINT "customer_audit_logs_customerPhone_fkey" FOREIGN KEY ("customerPhone") REFERENCES "customers"("phone") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_audit_logs" ADD CONSTRAINT "customer_audit_logs_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- Rules Prisma cannot express in schema.prisma. Reference copy: prisma/sql/manual_sql.sql
-- ============================================================

-- ------------------------------------------------------------
-- 1. Check constraints
-- ------------------------------------------------------------

-- A paid order must have paidAt
ALTER TABLE "orders" ADD CONSTRAINT "orders_paid_requires_paidat"
  CHECK ("paymentStatus" <> 'PAID' OR "paidAt" IS NOT NULL);

-- A delivery order requires an address
ALTER TABLE "orders" ADD CONSTRAINT "orders_delivery_requires_address"
  CHECK ("deliveryMethod" <> 'DELIVERY' OR "deliveryAddress" IS NOT NULL);

-- Valid amounts, quantities and dates
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_valid"
  CHECK (
    "subtotal" >= 0
    AND "deliveryFee" >= 0
    AND "discount" >= 0
    AND "discount" <= "subtotal"
    AND "total" > 0
    AND "total" = "subtotal" - "discount" + "deliveryFee"
  );

ALTER TABLE "order_items" ADD CONSTRAINT "order_items_qty_positive"
  CHECK ("quantity" > 0);

ALTER TABLE "order_items" ADD CONSTRAINT "order_items_amounts_valid"
  CHECK ("unitPrice" >= 0 AND "lineTotal" = "quantity" * "unitPrice");

ALTER TABLE "order_discounts" ADD CONSTRAINT "order_discounts_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "products" ADD CONSTRAINT "products_price_non_negative"
  CHECK ("price" >= 0);

ALTER TABLE "events" ADD CONSTRAINT "events_dates_valid"
  CHECK ("endsAt" > "startsAt");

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

ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_payment_window_valid"
  CHECK ("paymentWindowMinutes" BETWEEN 10 AND 1440);

-- ------------------------------------------------------------
-- 2. Partial indexes
-- ------------------------------------------------------------

-- Partial index for the KDS query (only real, active orders)
CREATE INDEX "orders_kds_idx" ON "orders" ("scheduledFor")
  WHERE status IN ('PENDING', 'IN_PREPARATION') AND "isTest" = false;

-- At most one open (ACTIVE or HANDOFF) session per customer.
CREATE UNIQUE INDEX "chat_sessions_one_open_per_customer"
  ON "chat_sessions" ("customerPhone")
  WHERE "status" IN ('ACTIVE', 'HANDOFF');

-- At most one ACTIVE payment link per order.
CREATE UNIQUE INDEX "payment_links_one_active_per_order"
  ON "payment_links" ("orderId")
  WHERE "status" = 'ACTIVE';

-- ------------------------------------------------------------
-- 3. Functions & triggers (isTest consistency)
-- ------------------------------------------------------------

-- orders.isTest must match customers.isTest when a customer is linked.
-- If the phone does not exist, let the foreign key constraint raise 23503.
CREATE OR REPLACE FUNCTION public.enforce_order_customer_test_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  customer_is_test boolean;
BEGIN
  IF NEW."customerPhone" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT "isTest" INTO customer_is_test FROM customers WHERE phone = NEW."customerPhone";
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF customer_is_test IS DISTINCT FROM NEW."isTest" THEN
    RAISE EXCEPTION 'orders.isTest (%) must match customers.isTest (%) of customer %',
      NEW."isTest", customer_is_test, NEW."customerPhone"
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "orders_test_flag_matches_customer"
  BEFORE INSERT OR UPDATE OF "isTest", "customerPhone" ON "orders"
  FOR EACH ROW EXECUTE FUNCTION public.enforce_order_customer_test_flag();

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
-- 5. Row Level Security (Supabase / PostgREST)
-- ------------------------------------------------------------

-- Without RLS, tables in "public" are exposed by the automatic data API (PostgREST).
-- RLS is enabled with no policies: the API stays closed and the backend (postgres role,
-- table owner) keeps working.
-- IMPORTANT: every future migration that creates a table must enable RLS on it.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;
