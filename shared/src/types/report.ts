import type { REPORT_PERIODS, SOLD_ITEMS_SORTS } from "@/constants/report";
import type { I18n } from "@/types/common";
import type { OrderChannel } from "@/types/order";

export type ReportPeriod = (typeof REPORT_PERIODS)[number];
export type SoldItemsSort = (typeof SOLD_ITEMS_SORTS)[number];

// Money is a 2dp string; every figure comes from order-item snapshots, net of returns, cancelled/deleted orders out.
export interface SalesTotals {
  // Orders with something still sold in them; a fully returned order is not counted.
  orderCount: number;
  itemCount: number;
  // Sold after both discount levels and returns: the sales figure, NOT money in hand.
  revenue: string;
  collectedRevenue: string;
  // Still with the delivery company.
  pendingCollectionAmount: string;
  pendingCollectionOrderCount: number;
  // Still owed by customers on credit; revenue = collected + pendingCollection + customerDebt.
  customerDebtAmount: string;
  customerDebtOrderCount: number;
  // Both discount levels together = itemDiscountAmount + orderDiscountAmount.
  discountAmount: string;
  // Taken off single pieces; already inside each product's figure in the per-product lists.
  itemDiscountAmount: string;
  // Taken off whole orders; never spread over the products, so it is shown on its own.
  orderDiscountAmount: string;
  averageOrderValue: string;

  // Admin only (rule 19), absent rather than zeroed; `profit` is GROSS, net lives on the report's `profit` block.
  cost?: string;
  profit?: string;
  // profit / revenue * 100; null with no revenue, since a number would be a divide-by-zero lie.
  margin?: string | null;
  // Lines sold with no cost recorded: they count as 0, so profit is optimistic while this is above zero.
  missingCostItems?: number;
}

// What was given away in the range, at the items' catalogue prices; never part of `revenue`.
export interface GiftTotals {
  orderCount: number;
  itemCount: number;
  value: string;
  // revenue + value: everything that left the shop, sold or given.
  soldWithGifts: string;
}

// One gifted product/variant in the range, for the gifts list behind the profit statement.
export interface GiftItem {
  productId: string | null;
  variantId: string | null;
  name: I18n;
  variantName: I18n | null;
  thumbnailUrl: string | null;
  quantity: number;
  // The catalogue price now (a gift line is stored at 0), and quantity × it.
  unitPrice: string;
  value: string;
}

// One sale line with pieces back from it, for the returns list behind the returns card.
export interface ReturnedItem {
  orderId: string;
  orderNumber: number;
  // When the original sale was made; returns are counted in the period of the sale.
  soldAt: string;
  productId: string | null;
  variantId: string | null;
  name: I18n;
  variantName: I18n | null;
  thumbnailUrl: string | null;
  // Pieces back in the shop, and how many of them were swapped for other pieces (the rest were refunded).
  returnedQuantity: number;
  exchangedQuantity: number;
  // What those pieces were sold for, after both discount levels.
  amount: string;
}

// One approved expense counted in the range, for the expenses list behind the profit statement.
export interface ReportExpense {
  id: string;
  date: string;
  category: I18n;
  note: string | null;
  amount: string;
  paidInCash: boolean;
}

// Kept apart from the totals, which are already net of it, so "sold 40 and 3 came back" is answerable.
// Every piece back in the shop, then split: refunded (money given back) or exchanged (swapped, no money back).
export interface ReturnsTotals {
  orderCount: number;
  itemCount: number;
  amount: string;
  refundedOrderCount: number;
  refundedItemCount: number;
  refundedAmount: string;
  exchangedOrderCount: number;
  exchangedItemCount: number;
  exchangedAmount: string;
}

export interface ChannelSales extends SalesTotals {
  channel: OrderChannel;
}

// A variant when the product has them, else the product; names are the sale-time snapshots.
export interface TopSeller {
  productId: string | null;
  variantId: string | null;
  name: I18n;
  variantName: I18n | null;
  sku: string | null;
  // The variant's own photo, else the product's; null for a quick-sold or removed piece.
  thumbnailUrl: string | null;
  quantity: number;
  // Before the piece's own discount.
  grossRevenue: string;
  // The piece's own discount (grossRevenue - revenue); order discounts are on SalesTotals instead.
  discountAmount: string;
  // After the piece's own discount only.
  revenue: string;
  // revenue - cost: an order discount is not charged to any one product.
  profit?: string;
}

// Admin only: sold = received + owed; gross = sold - COGS; net = gross - expenses - gifts at cost (gifts never count as sales).
export interface ProfitTotals {
  sold: string;
  received: string;
  // With the delivery company.
  owed: string;
  owedOrderCount: number;
  // Still owed by customers who bought on credit.
  customerDebt: string;
  customerDebtOrderCount: number;

  cogs: string;
  receivedCogs: string;
  // Approved expenses dated in the range, cash or not.
  expenses: string;
  giftCost: string;
  // expenses + giftCost, stated so no screen does money arithmetic of its own.
  overheads: string;

  grossProfit: string;
  netProfit: string;
  receivedGrossProfit: string;
  // Expenses come off in full here too: a bill is owed whether or not the courier has paid.
  receivedNetProfit: string;

  // Settings' margin (2dp) when profit is worked out from it, else null (profit from cost prices).
  // Then: giftCost is the gifts at their items' prices, netProfit = marginBase × margin,
  // receivedNetProfit = receivedMarginBase × margin, and cost prices are not used.
  marginPercent: string | null;
  // sold − overheads, and received − overheads; null outside the margin method.
  marginBase: string | null;
  receivedMarginBase: string | null;

  // NET margin (netProfit / sold * 100); null when nothing sold, since 0% would read as a loss.
  netMargin: string | null;

  missingCostItems: number;
}

// `profit` is absent for roles without cost, so a screen renders what arrived rather than deciding a role itself.
export interface PeriodSummary {
  totals: SalesTotals;
  profit?: ProfitTotals;
}

// GET /api/reports/sales-summary: today / this week / this month, all in one request for the dashboard.
export type SalesSummary = Record<ReportPeriod, PeriodSummary>;

// One local day of the dashboard's sales bars; `date` is the viewer's YYYY-MM-DD.
export interface DailySalesDay {
  date: string;
  revenue: string;
  orderCount: number;
}

// GET /api/reports/daily-sales: the last DASHBOARD_DAILY_SALES_DAYS local days, oldest first, empty days included.
export interface DailySales {
  days: DailySalesDay[];
}

// GET /api/reports/sales?from=&to= — the Reports page.
export interface SalesReport {
  // The instants covered, resolved from local dates + offset; `to` is exclusive.
  range: { from: string; to: string };
  totals: SalesTotals;
  profit?: ProfitTotals;
  returns: ReturnsTotals;
  gifts: GiftTotals;
  byChannel: ChannelSales[];
  topByRevenue: TopSeller[];
  topByQuantity: TopSeller[];
}

// GET /api/reports/period — the Sales log's headline; its rows come from /api/reports/sold-items (TopSeller[], paginated).
export interface SalesPeriod {
  range: { from: string; to: string };
  totals: SalesTotals;
  returns: ReturnsTotals;
  gifts: GiftTotals;
}
