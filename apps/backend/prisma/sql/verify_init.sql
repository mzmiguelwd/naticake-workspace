-- ============================================================
-- Naticake: verification of the init migration.
-- Local:    docker compose exec db psql -U postgres -d naticake -f /sql/verify_init.sql
-- Supabase: paste into the SQL Editor after applying the migration.
--
-- WARNING: run ONLY against an EMPTY database. It inserts temporary rows,
-- deletes customers/orders/products/categories at the end, and resets the
-- orderNumber sequence. Never run it against real data.
-- ============================================================
CREATE TEMP TABLE _verify (test text, result text);

DO $$
DECLARE
  v_order_id text := gen_random_uuid()::text;
  v_prod_id  text := gen_random_uuid()::text;
  v_cat_id   int;
BEGIN
  INSERT INTO customers (phone, "updatedAt") VALUES ('570000000001', now());
  INSERT INTO customers (phone, "isTest", "updatedAt") VALUES ('570000000002', true, now());

  -- 1) PAID without paidAt must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", status, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'PAID', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('PAID without paidAt', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('PAID without paidAt', 'OK: rejected');
  END;

  -- 2) Delivery without an address must fail
  BEGIN
    INSERT INTO orders (id, "customerPhone", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'DELIVERY', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Delivery without address', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Delivery without address', 'OK: rejected');
  END;

  -- 3) Positive control: a valid order must be accepted
  BEGIN
    INSERT INTO orders (id, "customerPhone", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (v_order_id, '570000000001', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Valid order (control)', 'OK: accepted');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Valid order (control)', 'FAIL: ' || SQLERRM);
  END;

  -- 4) Test order for a real customer must fail (isTest trigger)
  BEGIN
    INSERT INTO orders (id, "customerPhone", "isTest", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', true, 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('isTest differs from customer', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('isTest differs from customer', 'OK: rejected');
  END;

  -- 5) Quantity 0 must fail
  INSERT INTO categories (name) VALUES ('tmp-verify') RETURNING id INTO v_cat_id;
  INSERT INTO products (id, name, price, "categoryId", "updatedAt") VALUES (v_prod_id, 'tmp', 1000, v_cat_id, now());
  BEGIN
    INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
    VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 0, 1000, 0);
    INSERT INTO _verify VALUES ('Quantity 0', 'FAIL: allowed');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Quantity 0', 'OK: rejected');
  END;

  -- Cleanup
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

INSERT INTO _verify
SELECT 'Partial KDS index',
       CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'orders_kds_idx')
            THEN 'OK' ELSE 'FAIL' END;

-- Reset the order numbering (the database is empty)
SELECT setval(pg_get_serial_sequence('orders', 'orderNumber'), 1, false);

SELECT * FROM _verify;