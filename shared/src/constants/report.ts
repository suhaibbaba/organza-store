// Shared so the backend computes and the admin renders against one set of periods and limits.

// The three quick periods on the dashboard's Sales & Profit block.
export const REPORT_PERIODS = ["today", "week", "month"] as const;

// The shop's week starts on Saturday (JS getDay(): 0 = Sunday … 6 = Saturday).
export const REPORT_WEEK_START_DAY = 6;

// Minutes to ADD to UTC for the viewer's local time; the bounds cover every real zone.
export const REPORT_TZ_OFFSET_MIN_MINUTES = -840;
export const REPORT_TZ_OFFSET_MAX_MINUTES = 840;

// A picked range is plain local dates; the backend turns them into instants with the offset.
export const REPORT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// A year and a day, so "the last 12 months" always fits.
export const MAX_REPORT_RANGE_DAYS = 366;

// Best sellers are a bounded top N, not a browsable list.
export const DEFAULT_TOP_SELLERS_LIMIT = 5;
export const MAX_TOP_SELLERS_LIMIT = 50;

// The Sales log lists every piece sold in the range, a page at a time, by quantity unless asked otherwise.
export const SOLD_ITEMS_SORTS = ["quantity", "revenue"] as const;
export const DEFAULT_SOLD_ITEMS_SORT = "quantity";

// Margin percentage kept to money's 2 places, so the API never emits a repeating decimal.
export const MARGIN_DECIMAL_PLACES = 2;

// The default margin a sold piece without a cost is estimated at: 0% = cost is the price, 100% = cost is nothing.
export const DEFAULT_MARGIN_PERCENT_MIN = 0;
export const DEFAULT_MARGIN_PERCENT_MAX = 100;

// The dashboard's sales bars: today and the six days before it.
export const DASHBOARD_DAILY_SALES_DAYS = 7;
