import type { ReactNode } from "react";
import type { Pagination } from "@store/shared/types/common";
import type { OrderChannel } from "@store/shared/types/order";
import type {
  ChannelSales,
  DailySales,
  DailySalesDay,
  GiftItem,
  GiftTotals,
  PeriodSummary,
  ProfitTotals,
  ReportExpense,
  ReturnedItem,
  ReportPeriod,
  ReturnsTotals,
  SalesPeriod,
  SalesReport,
  SalesSummary,
  SalesTotals,
  SoldItemsSort,
  TopSeller,
} from "@store/shared/types/report";

export type {
  ChannelSales,
  DailySales,
  DailySalesDay,
  GiftItem,
  GiftTotals,
  PeriodSummary,
  ProfitTotals,
  ReportExpense,
  ReturnedItem,
  ReportPeriod,
  ReturnsTotals,
  SalesPeriod,
  SalesReport,
  SalesSummary,
  SalesTotals,
  SoldItemsSort,
  TopSeller,
};

export type ReportPresetKey = "today" | "last2Days" | "thisWeek" | "last7Days" | "last30Days" | "thisMonth" | "custom";

export type TopSellerRanking = "revenue" | "quantity";

// Local calendar dates (YYYY-MM-DD); the backend resolves them with the viewer's timezone offset.
export interface ReportRangeValue {
  preset: ReportPresetKey;
  from: string;
  to: string;
}

export interface ReportRangePickerProps {
  value: ReportRangeValue;
  onChange: (value: ReportRangeValue) => void;
  // The quick ranges offered; REPORT_PRESETS unless a screen needs its own.
  presets?: readonly ReportPresetKey[];
  // Test-selector name, so the same picker on two screens isn't one name.
  name?: string;
}

export interface ReportHeadlineProps {
  totals: SalesTotals;
  // Given, the sold card names what was given away beside it, and the two together.
  gifts?: GiftTotals;
  // Where each card leads (same dates); a card without one is not a link.
  links?: FigureLinks;
  // The Sales log credits each product with its own price, so the order discounts it leaves out get a card here.
  showOrderDiscount?: boolean;
}

export interface ReportProfitStatementProps {
  profit: ProfitTotals;
  // The report's local dates, so a line can open what it adds up for the same period.
  range: { from: string; to: string };
}

export interface ReportListModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  range: { from: string; to: string };
}

export interface ReportListPage<T> {
  items: T[];
  meta: Pagination | null;
}

export type StatementSign = "minus" | "equals";

export interface StatementRowProps {
  label: string;
  amount: string;
  sign?: StatementSign;
  emphasis?: "subtotal" | "total";
  name: string;
  // A line that adds something up opens it: a list in a modal, or a page in a new tab.
  onOpen?: () => void;
  href?: string;
  // What opening it shows, for screen readers.
  openLabel?: string;
}

export interface ReportOrdersCardProps {
  totals: SalesTotals;
  links?: FigureLinks;
}

export interface ReportFactRowProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  name: string;
  // Makes the row open the list behind the figure.
  href?: string;
}

export interface ReportChannelsCardProps {
  byChannel: ChannelSales[];
  links?: FigureLinks;
}

export interface ReportTopSellersProps {
  byRevenue: TopSeller[];
  byQuantity: TopSeller[];
  // The period's profit rate (2dp percent), shown in the profit column's label.
  margin?: string | null | undefined;
}

export interface ReportReturnsCardProps {
  returns: ReturnsTotals;
  // The report's local dates, for the list of returned pieces behind the card.
  range: { from: string; to: string };
}

export interface ReportErrorProps {
  error: unknown;
  onRetry: () => void;
}

// The report's local dates (yyyy-mm-dd), as the range picker holds them.
export interface ReportRangeDates {
  from: string;
  to: string;
}

// Where each figure of a period leads; absent = not a link for this person.
export interface FigureLinks {
  sold?: string;
  received?: string;
  owed?: string;
  orders?: string;
  pieces?: string;
  discounts?: string;
  channel?: (channel: OrderChannel) => string;
}
