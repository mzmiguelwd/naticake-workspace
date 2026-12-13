-- ============================================================
-- Naticake: integrity checks for the database rules Prisma cannot express
-- (CHECK constraints, the isTest triggers, partial and unique partial indexes, default data
-- and RLS).
--
-- Apply the migrations first, then run:
--   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f apps/backend/prisma/sql/verify_init.sql
-- CI does exactly that on every push, against an empty Postgres.
--
-- WARNING: run ONLY against a database with NO orders. The script inserts temporary
-- rows and deletes them again, but it also resets the orderNumber sequence, which would
-- collide with existing orders. The guard below refuses to run when orders exist
-- (use -v ON_ERROR_STOP=1 so psql stops at the guard), and the reset is skipped too.
-- The script exits with an error if any check fails.
-- ============================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM orders) THEN
    RAISE EXCEPTION 'verify_init.sql must only run against a database with no orders';
  END IF;
END $$;

CREATE TEMP TABLE _verify (test text, result text);

DO $$
DECLARE
  v_order_id text := gen_random_uuid()::text;
  v_prod_id  text := gen_random_uuid()::text;
  v_cat_id   int;
BEGIN
  INSERT INTO customers (phone, "updatedAt") VALUES ('570000000001', now());
  INSERT INTO customers (phone, "isTest", "updatedAt") VALUES ('570000000002', true, now());

  -- 1) Payment status PAID without paidAt must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "paymentStatus", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PAID', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Payment PAID without paidAt', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Payment PAID without paidAt', 'OK: rejected');
  END;

  -- 1b) Positive control: PAID with paidAt must be accepted (the rule is not over-restrictive)
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "paymentStatus", "paidAt", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PAID', now(), 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Payment PAID with paidAt (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Payment PAID with paidAt (control)', 'FAIL: ' || SQLERRM);
  END;

  -- 2) Delivery without an address must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'DELIVERY', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Delivery without address', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Delivery without address', 'OK: rejected');
  END;

  -- 3) Positive control: a valid order must be accepted
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (v_order_id, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Valid order (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Valid order (control)', 'FAIL: ' || SQLERRM);
  END;

  -- 4) Test order for a real customer must fail (isTest trigger, on INSERT)
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "isTest", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', true, 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('isTest differs from customer (insert)', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('isTest differs from customer (insert)', 'OK: rejected');
  END;

  -- 4b) Non-existent customer phone must raise foreign_key_violation (not check_violation from trigger)
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '579999999999', 'POS', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Non-existent customer raises FK error', 'FAIL: allowed');
  EXCEPTION
    WHEN foreign_key_violation THEN
      INSERT INTO _verify VALUES ('Non-existent customer raises FK error', 'OK: rejected');
    WHEN OTHERS THEN
      INSERT INTO _verify VALUES ('Non-existent customer raises FK error', 'FAIL: ' || SQLSTATE || ' ' || SQLERRM);
  END;

  -- 5) A total of 0 must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 0, 0, now());
    INSERT INTO _verify VALUES ('Total 0', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Total 0', 'OK: rejected');
  END;

  -- 5b) Mismatched order total (total != subtotal - discount + deliveryFee) must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, "deliveryFee", total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 10000, 2000, 15000, now());
    INSERT INTO _verify VALUES ('Order total mismatch', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Order total mismatch', 'OK: rejected');
  END;

  -- 5c) Negative discount must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, discount, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 10000, -1000, 11000, now());
    INSERT INTO _verify VALUES ('Negative order discount', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Negative order discount', 'OK: rejected');
  END;

  -- 5d) Discount greater than subtotal must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, discount, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 10000, 11000, -1000, now());
    INSERT INTO _verify VALUES ('Discount exceeds subtotal', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Discount exceeds subtotal', 'OK: rejected');
  END;

  -- 5e) Positive control: valid order with discount (e.g. combo) must be accepted
  BEGIN
    INSERT INTO orders (id, "customerPhone", source, "deliveryMethod", "scheduledFor", subtotal, discount, "discountReason", total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'POS', 'PICKUP', now() + interval '1 day', 21000, 1000, 'Combo galleta + granizado', 20000, now());
    INSERT INTO _verify VALUES ('Valid order with discount (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Valid order with discount (control)', 'FAIL: ' || SQLERRM);
  END;

  -- 6) Flipping isTest on an existing order must fail (isTest trigger, on UPDATE)
  BEGIN
    UPDATE orders SET "isTest" = true WHERE id = v_order_id;
    INSERT INTO _verify VALUES ('isTest differs from customer (update)', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('isTest differs from customer (update)', 'OK: rejected');
  END;

  -- 6b) Moving a real order to a test customer must fail (the trigger also fires on customerPhone)
  BEGIN
    UPDATE orders SET "customerPhone" = '570000000002' WHERE id = v_order_id;
    INSERT INTO _verify VALUES ('Order moved to a customer with another isTest', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Order moved to a customer with another isTest', 'OK: rejected');
  END;

  -- 7) Quantity 0 must fail
  INSERT INTO categories (name) VALUES ('tmp-verify') RETURNING id INTO v_cat_id;
  INSERT INTO products (id, name, price, "categoryId", "updatedAt") VALUES (v_prod_id, 'tmp', 1000, v_cat_id, now());
  BEGIN
    INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
    VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 0, 1000, 0);
    INSERT INTO _verify VALUES ('Quantity 0', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Quantity 0', 'OK: rejected');
  END;

  -- 7b) Mismatched lineTotal (lineTotal != quantity * unitPrice) must fail
  BEGIN
    INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
    VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 2, 1000, 1500);
    INSERT INTO _verify VALUES ('Order item lineTotal mismatch', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Order item lineTotal mismatch', 'OK: rejected');
  END;

  -- 8) The same product twice in one order must fail (unique orderId + productId)
  INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
  VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 1, 1000, 1000);
  BEGIN
    INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
    VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 1, 1000, 1000);
    INSERT INTO _verify VALUES ('Duplicate product in order', 'FAIL: allowed');
  EXCEPTION WHEN unique_violation THEN
    INSERT INTO _verify VALUES ('Duplicate product in order', 'OK: rejected');
  END;

  -- 9) Payment amount <= 0 must fail
  BEGIN
    INSERT INTO payments (id, "orderId", method, amount)
    VALUES (gen_random_uuid()::text, v_order_id, 'CASH', 0);
    INSERT INTO _verify VALUES ('Payment amount 0', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Payment amount 0', 'OK: rejected');
  END;

  -- 10) Negative product price must fail
  BEGIN
    INSERT INTO products (id, name, price, "categoryId", "updatedAt")
    VALUES (gen_random_uuid()::text, 'tmp-neg', -100, v_cat_id, now());
    INSERT INTO _verify VALUES ('Negative product price', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Negative product price', 'OK: rejected');
  END;

  -- 11) Event with endsAt <= startsAt must fail
  BEGIN
    INSERT INTO events (id, name, location, "startsAt", "endsAt", "updatedAt")
    VALUES (gen_random_uuid()::text, 'tmp-event', 'Cali', now() + interval '2 days', now() + interval '1 day', now());
    INSERT INTO _verify VALUES ('Event endsAt before startsAt', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Event endsAt before startsAt', 'OK: rejected');
  END;

  -- 12) Order discount amount <= 0 must fail
  BEGIN
    INSERT INTO order_discounts (id, "orderId", reason, amount)
    VALUES (gen_random_uuid()::text, v_order_id, 'Cortesía', 0);
    INSERT INTO _verify VALUES ('Order discount amount 0', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Order discount amount 0', 'OK: rejected');
  END;

  -- 13) A test chat session for a real customer must fail (chat_sessions isTest trigger)
  BEGIN
    INSERT INTO chat_sessions (id, "customerPhone", "isTest", "lastCustomerMessageAt", "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', true, now(), now() + interval '1 day', now());
    INSERT INTO _verify VALUES ('Chat session isTest differs from customer', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Chat session isTest differs from customer', 'OK: rejected');
  END;

  -- 14) One open (ACTIVE or HANDOFF) session per customer; closed sessions do not count
  BEGIN
    INSERT INTO chat_sessions (id, "customerPhone", "lastCustomerMessageAt", "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', now(), now() + interval '1 day', now());
    INSERT INTO chat_sessions (id, "customerPhone", status, "closedAt", "lastCustomerMessageAt", "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'CLOSED', now(), now(), now(), now());
    INSERT INTO _verify VALUES ('Open + closed session (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Open + closed session (control)', 'FAIL: ' || SQLERRM);
  END;
  BEGIN
    INSERT INTO chat_sessions (id, "customerPhone", status, "handoffAt", "lastCustomerMessageAt", "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'HANDOFF', now(), now(), now() + interval '1 day', now());
    INSERT INTO _verify VALUES ('Second open session for a customer', 'FAIL: allowed');
  EXCEPTION WHEN unique_violation THEN
    INSERT INTO _verify VALUES ('Second open session for a customer', 'OK: rejected');
  END;

  -- 15) A test payment link for a real order must fail (payment_links isTest trigger)
  BEGIN
    INSERT INTO payment_links (id, "orderId", provider, "providerLinkId", url, amount, "expiresAt", "isTest", "updatedAt")
    VALUES (gen_random_uuid()::text, v_order_id, 'fake', 'verify-test', 'https://example.test/pay', 10000, now() + interval '1 hour', true, now());
    INSERT INTO _verify VALUES ('Payment link isTest differs from order', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Payment link isTest differs from order', 'OK: rejected');
  END;

  -- 16) One ACTIVE payment link per order
  BEGIN
    INSERT INTO payment_links (id, "orderId", provider, "providerLinkId", url, amount, "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, v_order_id, 'fake', 'verify-1', 'https://example.test/pay/1', 10000, now() + interval '1 hour', now());
    INSERT INTO _verify VALUES ('Active payment link (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Active payment link (control)', 'FAIL: ' || SQLERRM);
  END;
  BEGIN
    INSERT INTO payment_links (id, "orderId", provider, "providerLinkId", url, amount, "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, v_order_id, 'fake', 'verify-2', 'https://example.test/pay/2', 10000, now() + interval '1 hour', now());
    INSERT INTO _verify VALUES ('Second active payment link for an order', 'FAIL: allowed');
  EXCEPTION WHEN unique_violation THEN
    INSERT INTO _verify VALUES ('Second active payment link for an order', 'OK: rejected');
  END;

  -- 17) A PAID link without paidAt and transaction id must fail
  BEGIN
    INSERT INTO payment_links (id, "orderId", provider, "providerLinkId", url, amount, status, "expiresAt", "updatedAt")
    VALUES (gen_random_uuid()::text, v_order_id, 'fake', 'verify-3', 'https://example.test/pay/3', 10000, 'PAID', now() + interval '1 hour', now());
    INSERT INTO _verify VALUES ('PAID payment link without transaction', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('PAID payment link without transaction', 'OK: rejected');
  END;

  -- 18) Time to pay outside 10-1440 minutes must fail
  BEGIN
    UPDATE business_settings SET "paymentWindowMinutes" = 5 WHERE id = 1;
    INSERT INTO _verify VALUES ('Payment window under 10 minutes', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Payment window under 10 minutes', 'OK: rejected');
  END;

  -- 19) Business settings is a single row (id = 1)
  BEGIN
    INSERT INTO business_settings (id, "updatedAt") VALUES (2, now());
    INSERT INTO _verify VALUES ('Second business settings row', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Second business settings row', 'OK: rejected');
  END;

  -- 20) Opening hours: valid weekday and opening before closing
  BEGIN
    UPDATE business_hours SET "opensAtMinute" = 1080, "closesAtMinute" = 720 WHERE weekday = 1;
    INSERT INTO _verify VALUES ('Opening hours closing before opening', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Opening hours closing before opening', 'OK: rejected');
  END;

  -- Cleanup (only the rows created above)
  DELETE FROM payment_links WHERE "orderId" = v_order_id;
  DELETE FROM chat_sessions WHERE "customerPhone" IN ('570000000001', '570000000002');
  DELETE FROM order_items WHERE "orderId" = v_order_id;
  DELETE FROM orders WHERE "customerPhone" IN ('570000000001', '570000000002');
  DELETE FROM products WHERE id = v_prod_id;
  DELETE FROM categories WHERE id = v_cat_id;
  DELETE FROM customers WHERE phone IN ('570000000001', '570000000002');
END $$;

-- Structure
INSERT INTO _verify
SELECT 'RLS enabled on all tables',
       CASE WHEN count(*) FILTER (WHERE NOT rowsecurity) = 0 THEN 'OK'
            ELSE 'FAIL: ' || string_agg(tablename, ', ') FILTER (WHERE NOT rowsecurity) END
FROM pg_tables WHERE schemaname = 'public';

-- The KDS index must be partial and filter on the operational statuses the kitchen screen shows.
INSERT INTO _verify
SELECT 'Partial KDS index',
       CASE WHEN EXISTS (
              SELECT 1 FROM pg_indexes
              WHERE schemaname = 'public'
                AND indexname = 'orders_kds_idx'
                AND indexdef LIKE '%WHERE%'
                AND indexdef LIKE '%''PENDING''%'
                AND indexdef LIKE '%''IN_PREPARATION''%'
                AND indexdef LIKE '%"isTest" = false%')
            THEN 'OK' ELSE 'FAIL' END;

-- The initial migration seeds the opening hours (7 days) and the settings row.
INSERT INTO _verify
SELECT 'Default business data',
       CASE WHEN (SELECT count(*) FROM business_hours) = 7
             AND (SELECT count(*) FROM business_settings WHERE id = 1) = 1
            THEN 'OK' ELSE 'FAIL' END;

-- Reset the order numbering, but only when there are no orders (never on real data)
SELECT setval(pg_get_serial_sequence('orders', 'orderNumber'), 1, false)
WHERE NOT EXISTS (SELECT 1 FROM orders);

SELECT * FROM _verify;

-- Make the script fail (non-zero exit with ON_ERROR_STOP) if any check failed.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM _verify WHERE result LIKE 'FAIL%') THEN
    RAISE EXCEPTION 'verify_init: at least one check failed (see the table above)';
  END IF;
END $$;