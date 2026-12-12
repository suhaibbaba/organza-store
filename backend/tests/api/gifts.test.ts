import { afterAll, describe, expect, it } from "vitest";
import { apiRequest } from "@tests/support/client";
import { getSession } from "@tests/support/auth";
import { createSellableProduct, readStock } from "@tests/support/orders";
import { num, salesReport } from "@tests/support/reports";
import { ERROR_CODES } from "@/constants";
import type { OrderDto } from "@tests/types";

// Gift orders (spec.md "Gifts"): they DEDUCT STOCK like a sale but are EXCLUDED FROM SALES, reported at cost.
describe("Gift orders", () => {
  const openedOrderIds: string[] = [];
  const openedProductIds: string[] = [];

  async function createOrder(token: string, body: unknown) {
    const res = await apiRequest<OrderDto>("/api/orders", { method: "POST", token, body });
    if (res.data?.id) {
      openedOrderIds.push(res.data.id);
    }
    return res;
  }

  async function sellableProduct(token: string, options?: Parameters<typeof createSellableProduct>[1]) {
    const product = await createSellableProduct(token, options);
    openedProductIds.push(product.id);
    return product;
  }

  afterAll(async () => {
    const admin = await getSession("ADMIN");
    for (const id of openedOrderIds) {
      await apiRequest(`/api/orders/${id}`, { method: "DELETE", token: admin.token });
    }
    for (const id of openedProductIds) {
      await apiRequest(`/api/products/${id}`, { method: "DELETE", token: admin.token });
    }
  });

  // What a gift is
  describe("giving stock away", () => {
    it("deducts stock and charges nothing", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "180", cost: "70", stock: 6 });

      const res = await createOrder(admin.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 2 }],
        note: "هدية لعروس",
      });

      expect(res.status).toBe(201);
      expect(res.data!.type).toBe("GIFT");
      // Same path as a counter sale: it opens finished, with the goods gone.
      expect(res.data!.status).toBe("COMPLETED");
      expect(res.data!.stockDeductedAt).not.toBeNull();
      expect(await readStock(admin.token, product.id)).toBe(4);

      // Priced at zero, NOT discounted to zero: a discounted line is a sale that earned less; a gift earned nothing.
      expect(num(res.data!.total)).toBe(0);
      expect(num(res.data!.subtotal)).toBe(0);
      expect(num(res.data!.discountAmount)).toBe(0);
      expect(res.data!.discountType).toBeNull();
      expect(num(res.data!.items[0].unitPrice)).toBe(0);
      expect(num(res.data!.items[0].lineTotal)).toBe(0);
      // ...but what the shop LOST is kept, because that is the figure a gift is reported at.
      expect(num(res.data!.items[0].unitCost)).toBe(70);

      // Nothing is owed on it, so it never joins the outstanding list.
      expect(res.data!.paymentStatus).toBe("COLLECTED");
    });

    it("ignores a discount sent alongside a gift", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "100", stock: 3 });

      const res = await createOrder(admin.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 1, discountType: "PERCENT", discountValue: "50" }],
        discountType: "AMOUNT",
        discountValue: "10",
      });

      // A discount off nothing is nothing — it is dropped, not applied to a zero subtotal.
      expect(res.status).toBe(201);
      expect(num(res.data!.total)).toBe(0);
      expect(res.data!.discountType).toBeNull();
      expect(res.data!.items[0].discountType).toBeNull();
    });

    it("stays out of an ordinary sale's way — a normal order is still a SALE", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "50", stock: 3 });

      const res = await createOrder(admin.token, {
        channel: "STORE",
        items: [{ productId: product.id, quantity: 1 }],
      });
      expect(res.data!.type).toBe("SALE");
      expect(num(res.data!.total)).toBe(50);
    });

    it("can be filtered for, and filtered out, on the orders list", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "20", stock: 3 });

      const gift = await createOrder(admin.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 1 }],
      });

      const gifts = await apiRequest<{ id: string; type: string }[]>("/api/orders?type=GIFT&pageSize=100", {
        token: admin.token,
      });
      expect(gifts.data!.some((order) => order.id === gift.data!.id)).toBe(true);
      for (const order of gifts.data!) {
        expect(order.type).toBe("GIFT");
      }

      const sales = await apiRequest<{ id: string }[]>("/api/orders?type=SALE&pageSize=100", {
        token: admin.token,
      });
      expect(sales.data!.some((order) => order.id === gift.data!.id)).toBe(false);
    });
  });

  // Who may give stock away
  describe("role gating", () => {
    it("refuses an Employee — filing a sale as a gift is how a piece walks out", async () => {
      const admin = await getSession("ADMIN");
      const employee = await getSession("EMPLOYEE");
      const product = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });

      const res = await createOrder(employee.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 1 }],
      });
      expect(res.status).toBe(403);
      expect(res.error?.code).toBe(ERROR_CODES.FORBIDDEN);

      // ...and no stock moved.
      expect(await readStock(admin.token, product.id)).toBe(3);

      // The same Employee may still ring the piece up as an ordinary sale.
      const sale = await createOrder(employee.token, {
        channel: "STORE",
        items: [{ productId: product.id, quantity: 1 }],
      });
      expect(sale.status).toBe(201);
    });

    it("lets a Manager give stock away", async () => {
      const admin = await getSession("ADMIN");
      const manager = await getSession("MANAGER");
      const product = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });

      const res = await createOrder(manager.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 1 }],
      });
      expect(res.status).toBe(201);
      expect(res.data!.type).toBe("GIFT");
      // A Manager may give it away but still may not see what it cost.
      expect(res.data!.items[0]).not.toHaveProperty("unitCost");
    });

    it("sends a gift over WhatsApp: delivered like any online order, nothing to collect", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });

      const res = await createOrder(admin.token, {
        channel: "WHATSAPP",
        type: "GIFT",
        customerName: "سارة",
        customerPhone: "+970599777111",
        items: [{ productId: product.id, quantity: 1 }],
      });
      expect(res.status).toBe(201);
      expect(res.data!.type).toBe("GIFT");
      expect(res.data!.status).toBe("NEW");
      expect(res.data!.paymentStatus).toBe("COLLECTED");
      expect(num(res.data!.total)).toBe(0);
      // Stock leaves when preparation starts, as for any online order.
      expect(await readStock(admin.token, product.id)).toBe(3);
    });
  });

  // One piece given away inside a sale (spec.md "Gifts": a gifted line)
  describe("a gifted line inside a sale", () => {
    it("prices that line at zero, keeps its cost, and charges the rest", async () => {
      const admin = await getSession("ADMIN");
      const dress = await sellableProduct(admin.token, { basePrice: "300", cost: "120", stock: 5 });
      const scarf = await sellableProduct(admin.token, { basePrice: "40", cost: "15", stock: 5 });

      const res = await createOrder(admin.token, {
        channel: "STORE",
        items: [
          { productId: dress.id, quantity: 1 },
          { productId: scarf.id, quantity: 1, gift: true, discountType: "PERCENT", discountValue: "50" },
        ],
      });

      expect(res.status).toBe(201);
      expect(res.data!.type).toBe("SALE");
      expect(num(res.data!.total)).toBe(300);
      const gifted = res.data!.items.find((item) => item.productId === scarf.id)!;
      expect(gifted.gift).toBe(true);
      expect(num(gifted.unitPrice)).toBe(0);
      expect(num(gifted.lineTotal)).toBe(0);
      // A gifted line has nothing to discount.
      expect(gifted.discountType).toBeNull();
      expect(num(gifted.unitCost)).toBe(15);
      expect(res.data!.items.find((item) => item.productId === dress.id)!.gift).toBe(false);
      // Both pieces leave the shelf.
      expect(await readStock(admin.token, scarf.id)).toBe(4);
    });

    it("files a sale whose every line is gifted as a gift order", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "60", stock: 3 });

      const res = await createOrder(admin.token, {
        channel: "WHATSAPP",
        customerName: "سارة",
        customerPhone: "+970599777112",
        items: [{ productId: product.id, quantity: 1, gift: true }],
      });
      expect(res.status).toBe(201);
      expect(res.data!.type).toBe("GIFT");
      // Nothing is owed, so it never waits in the collection queue.
      expect(res.data!.paymentStatus).toBe("COLLECTED");
    });

    it("refuses a gifted line without order.createGift", async () => {
      const admin = await getSession("ADMIN");
      const employee = await getSession("EMPLOYEE");
      const product = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });
      const other = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });

      const res = await createOrder(employee.token, {
        channel: "STORE",
        items: [
          { productId: product.id, quantity: 1 },
          { productId: other.id, quantity: 1, gift: true },
        ],
      });
      expect(res.status).toBe(403);
      expect(await readStock(admin.token, other.id)).toBe(3);
    });

    it("refuses giving away a quick-sold piece", async () => {
      const admin = await getSession("ADMIN");
      const res = await createOrder(admin.token, {
        channel: "STORE",
        items: [{ quickSell: { name: "شال", price: "30" }, quantity: 1, gift: true }],
      });
      expect(res.status).toBe(400);
    });

    it("takes a returned gifted line back onto the shelf and refunds nothing for it", async () => {
      const admin = await getSession("ADMIN");
      const dress = await sellableProduct(admin.token, { basePrice: "250", stock: 3 });
      const scarf = await sellableProduct(admin.token, { basePrice: "40", stock: 3 });

      const order = await createOrder(admin.token, {
        channel: "STORE",
        items: [
          { productId: dress.id, quantity: 1 },
          { productId: scarf.id, quantity: 1, gift: true },
        ],
      });
      const gifted = order.data!.items.find((item) => item.productId === scarf.id)!;

      const res = await apiRequest<OrderDto>(`/api/orders/${order.data!.id}/return`, {
        method: "POST",
        token: admin.token,
        body: { items: [{ orderItemId: gifted.id, quantity: 1 }] },
      });
      expect(res.status).toBe(200);
      expect(await readStock(admin.token, scarf.id)).toBe(3);
      // The sale is still worth what was paid for the dress.
      expect(num(res.data!.total)).toBe(250);
    });

    it("reports the gifted line as a gift, never as a sale", async () => {
      const admin = await getSession("ADMIN");
      const dress = await sellableProduct(admin.token, { basePrice: "300", cost: "100", stock: 5 });
      const scarf = await sellableProduct(admin.token, { basePrice: "40", cost: "15", stock: 5 });

      const before = await salesReport(admin.token);
      const res = await createOrder(admin.token, {
        channel: "STORE",
        items: [
          { productId: dress.id, quantity: 1 },
          { productId: scarf.id, quantity: 2, gift: true },
        ],
      });
      expect(res.status).toBe(201);
      const after = await salesReport(admin.token);

      expect(num(after.totals.revenue) - num(before.totals.revenue)).toBeCloseTo(300, 2);
      // Only the dress is a piece sold; the scarves are pieces given away.
      expect(num(after.totals.itemCount) - num(before.totals.itemCount)).toBe(1);
      expect(num(after.totals.cost) - num(before.totals.cost)).toBeCloseTo(100, 2);
      expect(num(after.profit!.giftCost) - num(before.profit!.giftCost)).toBeCloseTo(30, 2);
    });
  });

  // How a gift lands in the books
  describe("reporting", () => {
    it("adds nothing to sales, and its cost to what the shop spent", async () => {
      const admin = await getSession("ADMIN");
      const product = await sellableProduct(admin.token, { basePrice: "200", cost: "65", stock: 10 });

      const before = await salesReport(admin.token);

      const gift = await createOrder(admin.token, {
        channel: "STORE",
        type: "GIFT",
        items: [{ productId: product.id, quantity: 2 }],
      });
      expect(gift.status).toBe(201);

      const after = await salesReport(admin.token);

      // Excluded from sales ENTIRELY — counting it at zero revenue would still drag the order count and average.
      expect(num(after.totals.revenue) - num(before.totals.revenue)).toBeCloseTo(0, 2);
      expect(after.totals.orderCount - before.totals.orderCount).toBe(0);
      expect(after.totals.itemCount - before.totals.itemCount).toBe(0);
      // ...and not as cost of goods SOLD either: nothing was sold.
      expect(num(after.totals.cost) - num(before.totals.cost)).toBeCloseTo(0, 2);

      const storeBefore = before.byChannel.find((entry) => entry.channel === "STORE")!;
      const storeAfter = after.byChannel.find((entry) => entry.channel === "STORE")!;
      expect(storeAfter.orderCount - storeBefore.orderCount).toBe(0);

      // What it cost the shop shows up as a cost of doing business, taking exactly that off net profit.
      expect(num(after.profit!.giftCost) - num(before.profit!.giftCost)).toBeCloseTo(130, 2);
      expect(num(after.profit!.cogs) - num(before.profit!.cogs)).toBeCloseTo(0, 2);
      expect(num(after.profit!.grossProfit) - num(before.profit!.grossProfit)).toBeCloseTo(0, 2);
      expect(num(after.profit!.netProfit) - num(before.profit!.netProfit)).toBeCloseTo(-130, 2);
      expect(num(after.profit!.receivedNetProfit) - num(before.profit!.receivedNetProfit)).toBeCloseTo(-130, 2);
    });
  });
});
