import { afterAll, describe, expect, it } from "vitest";
import { apiRequest } from "@tests/support/client";
import { getSession } from "@tests/support/auth";
import { createSellableProduct } from "@tests/support/orders";
import { num, surroundingRange } from "@tests/support/reports";
import type { OrderDto, SalesPeriod, TopSeller } from "@tests/types";
import type { Setting } from "@store/shared/types/setting";
import { ERROR_CODES, MAX_PAGE_SIZE } from "@/constants";

// The Sales log: the period headline and every piece sold, gated on sales.view, cost absent below product.viewCost.
describe("Sales log", () => {
  const openedOrderIds: string[] = [];
  const openedProductIds: string[] = [];
  const { from, to } = surroundingRange();
  const rangeQuery = `from=${from}&to=${to}&tzOffset=0`;

  afterAll(async () => {
    const admin = await getSession("ADMIN");
    for (const id of openedOrderIds) {
      await apiRequest(`/api/orders/${id}`, { method: "DELETE", token: admin.token });
    }
    for (const id of openedProductIds) {
      await apiRequest(`/api/products/${id}`, { method: "DELETE", token: admin.token });
    }
  });

  async function period(token: string) {
    return apiRequest<SalesPeriod>(`/api/reports/period?${rangeQuery}`, { token });
  }

  // Walks every page, so the assertion never depends on how much else sold in the window.
  async function allSoldItems(token: string): Promise<TopSeller[]> {
    const items: TopSeller[] = [];
    for (let page = 1; ; page += 1) {
      const res = await apiRequest<TopSeller[]>(
        `/api/reports/sold-items?${rangeQuery}&page=${page}&pageSize=${MAX_PAGE_SIZE}`,
        { token },
      );
      expect(res.status).toBe(200);
      items.push(...res.data!);
      if (page >= res.meta!.totalPages) {
        return items;
      }
    }
  }

  it("lists a sold product with its quantity and moves the period's totals", async () => {
    const admin = await getSession("ADMIN");
    const product = await createSellableProduct(admin.token, { basePrice: "50", cost: "20", stock: 10 });
    openedProductIds.push(product.id);
    const before = (await period(admin.token)).data!;

    const order = await apiRequest<OrderDto>("/api/orders", {
      method: "POST",
      token: admin.token,
      body: { channel: "STORE", items: [{ productId: product.id, quantity: 3 }] },
    });
    expect(order.status).toBe(201);
    openedOrderIds.push(order.data!.id);

    const after = (await period(admin.token)).data!;
    expect(after.totals.itemCount - before.totals.itemCount).toBe(3);
    expect(num(after.totals.revenue) - num(before.totals.revenue)).toBeCloseTo(150, 2);

    const line = (await allSoldItems(admin.token)).find((item) => item.productId === product.id);
    expect(line?.quantity).toBe(3);
    expect(line?.revenue).toBe("150.00");
    expect(line?.profit).toBe("90.00");
  });

  // An item discount is the product's; an order discount stays on the totals instead of turning 10 into 9.64.
  it("credits a product with its own discount only and reports order discounts on their own", async () => {
    const admin = await getSession("ADMIN");
    const socks = await createSellableProduct(admin.token, { basePrice: "10", cost: "4", stock: 10 });
    const shirt = await createSellableProduct(admin.token, { basePrice: "182", cost: "100", stock: 10 });
    openedProductIds.push(socks.id, shirt.id);
    const before = (await period(admin.token)).data!;

    const order = await apiRequest<OrderDto>("/api/orders", {
      method: "POST",
      token: admin.token,
      body: {
        channel: "STORE",
        items: [
          { productId: socks.id, quantity: 1 },
          { productId: shirt.id, quantity: 1, discountType: "AMOUNT", discountValue: "2" },
        ],
        discountType: "AMOUNT",
        discountValue: "7",
      },
    });
    expect(order.status).toBe(201);
    openedOrderIds.push(order.data!.id);

    const items = await allSoldItems(admin.token);
    const socksLine = items.find((item) => item.productId === socks.id);
    expect(socksLine).toMatchObject({
      grossRevenue: "10.00",
      discountAmount: "0.00",
      revenue: "10.00",
      profit: "6.00",
    });
    const shirtLine = items.find((item) => item.productId === shirt.id);
    expect(shirtLine).toMatchObject({
      grossRevenue: "182.00",
      discountAmount: "2.00",
      revenue: "180.00",
      profit: "80.00",
    });

    // The money still adds up: 10 + 180 on the products, 7 off the order, 183 sold.
    const after = (await period(admin.token)).data!;
    expect(num(after.totals.revenue) - num(before.totals.revenue)).toBeCloseTo(183, 2);
    expect(num(after.totals.itemDiscountAmount) - num(before.totals.itemDiscountAmount)).toBeCloseTo(2, 2);
    expect(num(after.totals.orderDiscountAmount) - num(before.totals.orderDiscountAmount)).toBeCloseTo(7, 2);
    expect(num(after.totals.discountAmount) - num(before.totals.discountAmount)).toBeCloseTo(9, 2);
  });

  // With Settings' margin on, profit is that share of the sales and cost prices are not used.
  it("works profit out from the shop's margin and hides the margin below product.viewCost", async () => {
    const admin = await getSession("ADMIN");
    const manager = await getSession("MANAGER");
    const original = (await apiRequest<Setting>("/api/settings", { token: admin.token })).data!.defaultMarginPercent;
    // A real cost of 90 would leave 20 of profit; the margin method ignores it.
    const product = await createSellableProduct(admin.token, { basePrice: "100", cost: "90", stock: 10 });
    openedProductIds.push(product.id);

    try {
      const set = await apiRequest<Setting>("/api/settings", {
        method: "PATCH",
        token: admin.token,
        body: { defaultMarginPercent: 40 },
      });
      expect(set.status).toBe(200);
      expect(set.data!.defaultMarginPercent).toBe("40.00");

      const order = await apiRequest<OrderDto>("/api/orders", {
        method: "POST",
        token: admin.token,
        body: { channel: "STORE", items: [{ productId: product.id, quantity: 2 }] },
      });
      expect(order.status).toBe(201);
      openedOrderIds.push(order.data!.id);

      // 2 × 100 sold at a 40% margin.
      const line = (await allSoldItems(admin.token)).find((item) => item.productId === product.id);
      expect(line).toMatchObject({ revenue: "200.00", profit: "80.00" });
      const totals = (await period(admin.token)).data!.totals;
      expect(totals.margin).toBe("40.00");
      expect(totals.missingCostItems).toBe(0);

      // Cost-derived (rule 19): absent for a Manager, not null.
      const managerView = await apiRequest<Setting>("/api/settings", { token: manager.token });
      expect(managerView.status).toBe(200);
      expect(managerView.data).not.toHaveProperty("defaultMarginPercent");
    } finally {
      await apiRequest("/api/settings", {
        method: "PATCH",
        token: admin.token,
        body: { defaultMarginPercent: original === undefined || original === null ? null : Number(original) },
      });
    }
  });

  it("pages within the requested size and reports the total", async () => {
    const admin = await getSession("ADMIN");
    const res = await apiRequest<TopSeller[]>(`/api/reports/sold-items?${rangeQuery}&pageSize=1&sortBy=revenue`, {
      token: admin.token,
    });
    expect(res.status).toBe(200);
    expect(res.data!.length).toBeLessThanOrEqual(1);
    expect(res.meta).toMatchObject({ page: 1, pageSize: 1 });
    expect(res.meta!.totalPages).toBe(Math.max(1, res.meta!.total));
  });

  it("gives a Manager the figures without cost or profit", async () => {
    const manager = await getSession("MANAGER");
    const totals = await period(manager.token);
    expect(totals.status).toBe(200);
    expect(totals.data!.totals).not.toHaveProperty("cost");
    expect(totals.data!.totals).not.toHaveProperty("profit");

    const items = await allSoldItems(manager.token);
    for (const item of items) {
      expect(item).not.toHaveProperty("profit");
    }
  });

  it("refuses an Employee both endpoints", async () => {
    const employee = await getSession("EMPLOYEE");
    expect((await period(employee.token)).status).toBe(403);
    const items = await apiRequest(`/api/reports/sold-items?${rangeQuery}`, { token: employee.token });
    expect(items.status).toBe(403);
  });

  it("rejects a range that runs backwards", async () => {
    const admin = await getSession("ADMIN");
    const res = await apiRequest(`/api/reports/sold-items?from=${to}&to=${from}&tzOffset=0`, { token: admin.token });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.error)).toContain(ERROR_CODES.REPORT_RANGE_INVALID);
  });
});
