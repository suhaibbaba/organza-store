-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "gift" BOOLEAN NOT NULL DEFAULT false;

-- Every line of an existing whole-order gift is a gifted line.
UPDATE "OrderItem" oi SET "gift" = true FROM "Order" o WHERE o.id = oi."orderId" AND o.type = 'GIFT';
