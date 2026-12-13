-- ============================================================
-- Rules Prisma cannot express in schema.prisma. Reference copy of the end of the initial
-- migration (migrations/20261213000000_init): keep both in sync.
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
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_positive"
  CHECK ("total" > 0);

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
