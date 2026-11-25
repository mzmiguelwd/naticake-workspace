-- Every table must have Row Level Security enabled (checked by prisma/sql/verify_init.sql).
-- The events and order_audit_logs migrations created their tables without it.
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_audit_logs" ENABLE ROW LEVEL SECURITY;