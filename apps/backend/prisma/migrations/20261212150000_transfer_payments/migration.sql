-- Bank transfer payments for WhatsApp orders while no payment gateway is active: the bot sends
-- the Admin's instructions, the customer sends a proof and staff verify it in the bank.

-- One payment window for both flows: the link's validity or the time to send the proof.
ALTER TABLE "business_settings" RENAME COLUMN "paymentLinkTtlMinutes" TO "paymentWindowMinutes";
ALTER TABLE "business_settings" RENAME CONSTRAINT "business_settings_ttl_valid"
  TO "business_settings_payment_window_valid";

-- Accounts and steps the bot sends; null means the team sends them by hand.
ALTER TABLE "business_settings" ADD COLUMN "transferInstructions" VARCHAR(500);

-- Deadline to send the proof, and when the one reminder was sent.
ALTER TABLE "orders" ADD COLUMN "paymentDueAt" TIMESTAMP(3);
ALTER TABLE "orders" ADD COLUMN "paymentReminderSentAt" TIMESTAMP(3);
CREATE INDEX "orders_paymentStatus_paymentDueAt_idx" ON "orders"("paymentStatus", "paymentDueAt");
