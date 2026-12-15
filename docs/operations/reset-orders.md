# Clearing Orders Before Handing Over

Leaves production with no orders, payments or bot conversations, and the next order numbered
`#1`, while keeping everything the shop set up: products, categories, events, combos, users and
roles, opening hours, settings, the fortune cookie notes, test phones and push subscriptions.

Use it once, right before the client starts using the app, to clear demos and tests (for
example, orders made while recording a video). After that, never: it deletes real sales.

## Why every order goes

Test and real orders share one counter (`orders.orderNumber`; the app shows test ones as
`T-#n`). For the next real order to be `#1`, test orders are deleted too.

## 1. Look first (Supabase → SQL Editor)

```sql
SELECT "orderNumber", "isTest", "customerPhone", status, "createdAt"
FROM orders ORDER BY "orderNumber";

SELECT phone, name, "isTest", "createdAt"
FROM customers ORDER BY "createdAt";
```

In the second list, note any phone with `isTest = false` that belongs to the team (a phone that
wrote to the bot before it was registered as a test phone). Real customers stay.

## 2. Clear (one transaction: all or nothing)

Replace the phones in the last `DELETE` with the ones noted above, or remove that line if there
are none.

```sql
BEGIN;

-- Payments, payment links and history (they do not cascade from orders)
DELETE FROM payment_links;
DELETE FROM payments;
DELETE FROM order_status_history;
DELETE FROM order_audit_logs;

-- Orders (their items, combos and discounts cascade)
DELETE FROM orders;

-- Bot conversations; their messages cascade
DELETE FROM chat_sessions;

-- Team phones saved as real customers (their history cascades)
DELETE FROM customers WHERE phone IN ('57XXXXXXXXXX') AND "isTest" = false;

-- The next order is #1
SELECT setval(pg_get_serial_sequence('orders', 'orderNumber'), 1, false);

COMMIT;
```

## 3. Check

```sql
SELECT 'orders'                AS tabla, count(*) AS filas FROM orders
UNION ALL SELECT 'order_items',          count(*) FROM order_items
UNION ALL SELECT 'order_combos',         count(*) FROM order_combos
UNION ALL SELECT 'order_discounts',      count(*) FROM order_discounts
UNION ALL SELECT 'payments',             count(*) FROM payments
UNION ALL SELECT 'payment_links',        count(*) FROM payment_links
UNION ALL SELECT 'order_status_history', count(*) FROM order_status_history
UNION ALL SELECT 'order_audit_logs',     count(*) FROM order_audit_logs
UNION ALL SELECT 'chat_sessions',        count(*) FROM chat_sessions
UNION ALL SELECT 'chat_messages',        count(*) FROM chat_messages
UNION ALL SELECT 'customers (reales)',   count(*) FROM customers WHERE "isTest" = false
UNION ALL SELECT 'customers (prueba)',   count(*) FROM customers WHERE "isTest" = true
UNION ALL SELECT 'customer_audit_logs',  count(*) FROM customer_audit_logs
UNION ALL SELECT 'siguiente pedido = #',
  COALESCE(s.last_value + 1, s.start_value)
  FROM pg_sequences s
  WHERE s.schemaname = 'public' AND s.sequencename = 'orders_orderNumber_seq';
```

Expected output:

| tabla                | filas                                          |
| -------------------- | ---------------------------------------------- |
| orders               | 0                                              |
| order_items          | 0                                              |
| order_combos         | 0                                              |
| order_discounts      | 0                                              |
| payments             | 0                                              |
| payment_links        | 0                                              |
| order_status_history | 0                                              |
| order_audit_logs     | 0                                              |
| chat_sessions        | 0                                              |
| chat_messages        | 0                                              |
| customers (reales)   | 0, or the real customers that were kept        |
| customers (prueba)   | any number (test customers are harmless)       |
| customer_audit_logs  | 0, or the history of the customers that remain |
| siguiente pedido = # | 1                                              |

If the last row is missing, the sequence has another name:
`SELECT pg_get_serial_sequence('orders', 'orderNumber');`.

## 4. After

- Sign in as the Admin and open Métricas: no sales.
- Before testing again, make sure the phone is registered in the Dev screen as a test phone;
  otherwise its orders are real ones again.
