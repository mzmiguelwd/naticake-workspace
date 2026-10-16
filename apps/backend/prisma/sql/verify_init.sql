-- ============================================================
-- Naticake — Verificación de la migración inicial
-- Ejecutar en Supabase > SQL Editor DESPUÉS de aplicar la migración.
-- Usa datos temporales que se eliminan al final. Solo con la base vacía
-- (al terminar reinicia la secuencia de orderNumber).
-- ============================================================
CREATE TEMP TABLE _verify (prueba text, resultado text);

DO $$
DECLARE
  v_order_id text := gen_random_uuid()::text;
  v_prod_id  text := gen_random_uuid()::text;
  v_cat_id   int;
BEGIN
  INSERT INTO customers (phone, "updatedAt") VALUES ('570000000001', now());
  INSERT INTO customers (phone, "isTest", "updatedAt") VALUES ('570000000002', true, now());

  -- 1) PAID sin paidAt debe fallar
  BEGIN
    INSERT INTO orders (id, "customerPhone", status, "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'PAID', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('PAID sin paidAt', 'FALLO: se permitió');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('PAID sin paidAt', 'OK: rechazado');
  END;

  -- 2) Domicilio sin dirección debe fallar
  BEGIN
    INSERT INTO orders (id, "customerPhone", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', 'DELIVERY', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Domicilio sin dirección', 'FALLO: se permitió');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Domicilio sin dirección', 'OK: rechazado');
  END;

  -- 3) Control positivo: un pedido válido sí entra
  BEGIN
    INSERT INTO orders (id, "customerPhone", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (v_order_id, '570000000001', 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('Pedido válido (control)', 'OK: aceptado');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO _verify VALUES ('Pedido válido (control)', 'FALLO: ' || SQLERRM);
  END;

  -- 4) Pedido real para un cliente de prueba debe fallar (trigger RN-06)
  BEGIN
    INSERT INTO orders (id, "customerPhone", "isTest", "deliveryMethod", "scheduledFor", subtotal, total, "updatedAt")
    VALUES (gen_random_uuid()::text, '570000000001', true, 'PICKUP', now() + interval '1 day', 10000, 10000, now());
    INSERT INTO _verify VALUES ('isTest distinto al del cliente', 'FALLO: se permitió');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('isTest distinto al del cliente', 'OK: rechazado');
  END;

  -- 5) Cantidad 0 debe fallar
  INSERT INTO categories (name) VALUES ('tmp-verify') RETURNING id INTO v_cat_id;
  INSERT INTO products (id, name, price, "categoryId", "updatedAt") VALUES (v_prod_id, 'tmp', 1000, v_cat_id, now());
  BEGIN
    INSERT INTO order_items (id, "orderId", "productId", quantity, "unitPrice", "lineTotal")
    VALUES (gen_random_uuid()::text, v_order_id, v_prod_id, 0, 1000, 0);
    INSERT INTO _verify VALUES ('Cantidad 0', 'FALLO: se permitió');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO _verify VALUES ('Cantidad 0', 'OK: rechazado');
  END;

  -- Limpieza
  DELETE FROM order_items WHERE "orderId" = v_order_id;
  DELETE FROM orders WHERE "customerPhone" IN ('570000000001', '570000000002');
  DELETE FROM products WHERE id = v_prod_id;
  DELETE FROM categories WHERE id = v_cat_id;
  DELETE FROM customers WHERE phone IN ('570000000001', '570000000002');
END $$;

-- Estructura
INSERT INTO _verify
SELECT 'RLS habilitado en todas las tablas',
       CASE WHEN count(*) FILTER (WHERE NOT rowsecurity) = 0 THEN 'OK'
            ELSE 'FALLO: ' || string_agg(tablename, ', ') FILTER (WHERE NOT rowsecurity) END
FROM pg_tables WHERE schemaname = 'public';

INSERT INTO _verify
SELECT 'Índice parcial del KDS',
       CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'orders_kds_idx')
            THEN 'OK' ELSE 'FALLO' END;

-- Reinicia la numeración de pedidos (la base está vacía)
SELECT setval(pg_get_serial_sequence('orders', 'orderNumber'), 1, false);

SELECT * FROM _verify;
