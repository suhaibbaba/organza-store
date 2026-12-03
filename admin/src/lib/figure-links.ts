import { can } from "@store/shared/lib/permissions";
import type { SessionUser } from "@/types/auth";
import type { FigureLinks, ReportRangeDates } from "@/types/report";

// Where a figure leads: the list behind it, for the same dates, offered only to whoever may open that list.

function withQuery(path: string, params: Record<string, string>): string {
  return `${path}?${new URLSearchParams(params).toString()}`;
}

export function salesLogHref(range: ReportRangeDates): string {
  return withQuery("/sales", { preset: "custom", from: range.from, to: range.to });
}

export function ordersHref(range: ReportRangeDates, extra: Record<string, string> = {}): string {
  return withQuery("/orders", { ...extra, dateFrom: range.from, dateTo: range.to });
}

export function collectionHref(range: ReportRangeDates): string {
  return withQuery("/orders/collection", { dateFrom: range.from, dateTo: range.to });
}

export const OWING_CUSTOMERS_HREF = withQuery("/customers", { owing: "true" });
export const OWED_SUPPLIERS_HREF = withQuery("/suppliers", { owing: "true" });

// The links a period's figures may carry for this person; `onSalesLog` sends "sold" to the orders instead of itself.
export function periodFigureLinks(
  user: SessionUser | null,
  range: ReportRangeDates,
  options: { onSalesLog?: boolean; owedByCourier?: boolean } = {},
): FigureLinks {
  const links: FigureLinks = {};
  const viewOrders = can(user, "order.view");
  if (can(user, "sales.view") && !options.onSalesLog) {
    links.sold = salesLogHref(range);
    links.pieces = salesLogHref(range);
  } else if (viewOrders) {
    links.sold = ordersHref(range);
  }
  if (viewOrders) {
    links.received = ordersHref(range, { paymentStatus: "COLLECTED" });
    links.orders = ordersHref(range);
    links.discounts = ordersHref(range, { discount: "ANY" });
    links.channel = (channel) => ordersHref(range, { channel });
  }
  // Owed is the courier's cash first; with nothing at the courier it is what customers owe on account.
  if (options.owedByCourier !== false && can(user, "order.markCollected")) {
    links.owed = collectionHref(range);
  } else if (can(user, "customer.view")) {
    links.owed = OWING_CUSTOMERS_HREF;
  }
  return links;
}
