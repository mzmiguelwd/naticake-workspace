-- Products sold only at the store (e.g. granizados): the POS sells them, but the WhatsApp bot,
-- its LLM and the Meta catalog never offer them. Existing products stay available.
ALTER TABLE "products" ADD COLUMN "availableOnWhatsApp" BOOLEAN NOT NULL DEFAULT true;
