/*
  Warnings:

  - A unique constraint covering the columns `[username]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `username` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- Allow email to be nullable
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;

-- Add username as nullable first so existing rows don't fail
ALTER TABLE "users" ADD COLUMN "username" VARCHAR(50);

-- Backfill existing users using the part before '@' from their email
UPDATE "users"
SET "username" = LOWER(SPLIT_PART("email", '@', 1))
WHERE "username" IS NULL;

-- Enforce NOT NULL and UNIQUE
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");