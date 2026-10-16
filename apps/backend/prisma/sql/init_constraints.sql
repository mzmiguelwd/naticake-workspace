-- ============================================================
-- Naticake — Reglas que Prisma no puede expresar (HT-02)
-- Se PEGA AL FINAL de prisma/migrations/<fecha>_init/migration.sql
-- ============================================================

-- RN-02: un pedido solo puede salir de PENDING_PAYMENT/CANCELLED si tiene paidAt
ALTER TABLE "orders" ADD CONSTRAINT "orders_paid_requires_paidat"
  CHECK (status IN ('PENDING_PAYMENT', 'CANCELLED') OR "paidAt" IS NOT NULL);

-- RN-03: un domicilio exige dirección
ALTER TABLE "orders" ADD CONSTRAINT "orders_delivery_requires_address"
  CHECK ("deliveryMethod" <> 'DELIVERY' OR "deliveryAddress" IS NOT NULL);

-- Montos y cantidades válidos
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_positive" CHECK ("total" > 0);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_qty_positive" CHECK ("quantity" > 0);

-- Índice parcial para la consulta del KDS (solo pedidos reales y activos)
CREATE INDEX "orders_kds_idx" ON "orders" ("scheduledFor")
  WHERE status IN ('PAID', 'IN_PREPARATION') AND "isTest" = false;

-- RN-06: orders.isTest debe coincidir con customers.isTest
CREATE OR REPLACE FUNCTION public.enforce_order_customer_test_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  customer_is_test boolean;
BEGIN
  SELECT "isTest" INTO customer_is_test FROM customers WHERE phone = NEW."customerPhone";
  IF customer_is_test IS DISTINCT FROM NEW."isTest" THEN
    RAISE EXCEPTION 'orders.isTest (%) debe coincidir con customers.isTest (%) del cliente %',
      NEW."isTest", customer_is_test, NEW."customerPhone"
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "orders_test_flag_matches_customer"
  BEFORE INSERT OR UPDATE OF "isTest", "customerPhone" ON "orders"
  FOR EACH ROW EXECUTE FUNCTION public.enforce_order_customer_test_flag();

-- Seguridad en Supabase: sin RLS, las tablas de "public" quedan expuestas por la
-- API de datos automática (PostgREST). Se habilita RLS sin políticas: la API queda
-- cerrada y el backend (rol postgres, dueño de las tablas) sigue accediendo.
-- IMPORTANTE: repetir ALTER TABLE ... ENABLE ROW LEVEL SECURITY en cada tabla nueva.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;
