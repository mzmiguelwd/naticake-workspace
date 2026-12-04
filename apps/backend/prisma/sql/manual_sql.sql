-- ============================================================
-- Rules Prisma cannot express in schema.prisma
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

-- ------------------------------------------------------------
-- 2. Partial indexes
-- ------------------------------------------------------------

-- Partial index for the KDS query (only real, active orders)
CREATE INDEX "orders_kds_idx" ON "orders" ("scheduledFor")
  WHERE status IN ('PENDING', 'IN_PREPARATION') AND "isTest" = false;

-- ------------------------------------------------------------
-- 3. Functions & triggers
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

-- ------------------------------------------------------------
-- 4. Row Level Security (Supabase / PostgREST)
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