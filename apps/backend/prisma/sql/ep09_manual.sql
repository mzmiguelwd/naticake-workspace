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
