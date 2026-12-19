-- Public page settings: the hero headline, tagline and photos, the store address and the
-- social accounts become editable in Settings. Defaults are the texts the page showed until
-- now, so the live page looks the same until the Admin changes something.

-- AlterTable
ALTER TABLE "business_settings" ADD COLUMN     "heroLeftImageUrl" TEXT,
ADD COLUMN     "heroMainImageUrl" TEXT,
ADD COLUMN     "heroRightImageUrl" TEXT,
ADD COLUMN     "heroTagline" VARCHAR(80) NOT NULL DEFAULT 'Galletas artesanales en Cali.',
ADD COLUMN     "heroTitle" VARCHAR(60) NOT NULL DEFAULT 'Caigamos en la tentación',
ADD COLUMN     "instagramHandle" VARCHAR(30) DEFAULT 'naticake___',
ADD COLUMN     "storeCity" VARCHAR(80) NOT NULL DEFAULT 'Cali, Valle del Cauca',
ADD COLUMN     "storePlace" VARCHAR(80) NOT NULL DEFAULT 'Centro Comercial Jardín Plaza',
ADD COLUMN     "storePlaceDetail" VARCHAR(120) DEFAULT 'Plazoleta de H&M, frente al local de Vélez',
ADD COLUMN     "tiktokHandle" VARCHAR(30) DEFAULT 'naticake___';

-- Usernames only: letters, digits, dots and underscores (what Instagram and TikTok allow).
ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_social_handles_valid"
  CHECK (
    ("instagramHandle" IS NULL OR "instagramHandle" ~ '^[A-Za-z0-9._]{1,30}$')
    AND ("tiktokHandle" IS NULL OR "tiktokHandle" ~ '^[A-Za-z0-9._]{1,30}$')
  );
