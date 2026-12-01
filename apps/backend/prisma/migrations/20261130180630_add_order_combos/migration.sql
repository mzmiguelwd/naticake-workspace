-- CreateTable
CREATE TABLE "order_combos" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "comboId" TEXT,
    "comboName" VARCHAR(80) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitDiscount" DECIMAL(12,2) NOT NULL,
    "totalDiscount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "order_combos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_combos_comboId_idx" ON "order_combos"("comboId");

-- CreateIndex
CREATE UNIQUE INDEX "order_combos_orderId_comboId_key" ON "order_combos"("orderId", "comboId");

-- AddForeignKey
ALTER TABLE "order_combos" ADD CONSTRAINT "order_combos_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_combos" ADD CONSTRAINT "order_combos_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "combos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
