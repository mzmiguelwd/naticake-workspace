-- This is an empty migration.

-- orders.isTest must match customers.isTest when a customer is linked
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
  IF customer_is_test IS DISTINCT FROM NEW."isTest" THEN
    RAISE EXCEPTION 'orders.isTest (%) must match customers.isTest (%) of customer %',
      NEW."isTest", customer_is_test, NEW."customerPhone"
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;