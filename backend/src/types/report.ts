import type { Prisma } from "@prisma/client";
import type {
  ChannelSales,
  DailySales,
  DailySalesDay,
  GiftItem,
  GiftTotals,
  ProfitTotals,
  ReportExpense,
  ReturnedItem,
  ReportPeriod,
  ReturnsTotals,
  SalesPeriod,
  SalesReport,
  SalesSummary,
  SalesTotals,
  TopSeller,
} from "@store/shared/types/report";

export type {
  ChannelSales,
  DailySales,
  DailySalesDay,
  GiftItem,
  GiftTotals,
  ProfitTotals,
  ReportExpense,
  ReturnedItem,
  ReportPeriod,
  ReturnsTotals,
  SalesPeriod,
  SalesReport,
  SalesSummary,
  SalesTotals,
  TopSeller,
};

// A report window as instants; `to` is exclusive, so 1–3 August ends at local midnight on the 4th.
export interface ReportRange {
  from: Date;
  to: Date;
}

// Raw aggregate rows (Decimal, BigInt), converted only by the serializers in lib/reports.ts.

export interface SalesAggregateRow {
  orderCount: bigint;
  itemCount: Prisma.Decimal | null;
  revenue: Prisma.Decimal | null;
  collectedRevenue: Prisma.Decimal | null;
  pendingCollectionAmount: Prisma.Decimal | null;
  pendingCollectionOrderCount: bigint;
  customerDebtAmount: Prisma.Decimal | null;
  customerDebtOrderCount: bigint;
  grossRevenue: Prisma.Decimal | null;
  // After item discounts, before order discounts: the gap to `revenue` is what the order discounts took.
  lineRevenue: Prisma.Decimal | null;
  cost: Prisma.Decimal | null;
  // COGS on the paid-for part — what makes a received-only profit answerable.
  collectedCost: Prisma.Decimal | null;
  missingCostItems: bigint;
  returnedOrderCount: bigint;
  returnedItemCount: Prisma.Decimal | null;
  returnedAmount: Prisma.Decimal | null;
  exchangedOrderCount: bigint;
  exchangedItemCount: Prisma.Decimal | null;
  exchangedAmount: Prisma.Decimal | null;
  refundedOrderCount: bigint;
}

// One local day's sales; `date` is already the viewer's YYYY-MM-DD.
export interface DailySalesRow {
  date: string;
  orderCount: bigint;
  revenue: Prisma.Decimal | null;
}

export interface ChannelAggregateRow extends SalesAggregateRow {
  channel: string;
}

// Cost of stock given away; its own query, since gifts are kept out of the sales view entirely.
export interface GiftAggregateRow {
  orderCount: bigint;
  itemCount: Prisma.Decimal | null;
  cost: Prisma.Decimal | null;
  // At the items' prices: what the margin method charges for a gift.
  value: Prisma.Decimal | null;
  // Settings' margin, NULL when profit comes from cost prices.
  marginPercent: Prisma.Decimal | null;
}

export interface ReturnedItemRow {
  orderId: string;
  orderNumber: number;
  soldAt: Date;
  productId: string | null;
  variantId: string | null;
  name: unknown;
  variantName: unknown;
  returnedQuantity: Prisma.Decimal | null;
  exchangedQuantity: Prisma.Decimal | null;
  amount: Prisma.Decimal | null;
}

export interface GiftItemRow {
  productId: string | null;
  variantId: string | null;
  name: unknown;
  variantName: unknown;
  quantity: Prisma.Decimal | null;
  value: Prisma.Decimal | null;
}

export interface TopSellerRow {
  productId: string | null;
  variantId: string | null;
  name: unknown;
  variantName: unknown;
  sku: string | null;
  quantity: Prisma.Decimal | null;
  // Before the item's own discount.
  grossRevenue: Prisma.Decimal | null;
  // After the item's own discount only; order discounts stay on the order.
  revenue: Prisma.Decimal | null;
  cost: Prisma.Decimal | null;
}
