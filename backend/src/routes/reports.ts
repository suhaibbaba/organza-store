import { Router } from "express";
import { can } from "@store/shared/lib/permissions";
import { asyncHandler } from "@/middleware/asyncHandler";
import { requireAuth, requirePermission } from "@/middleware/auth";
import { validateQuery } from "@/middleware/validate";
import { sendOk } from "@/lib/response";
import { lastDaysRange, localDatesIn, periodRange, pickedRange } from "@/lib/reportRange";
import {
  countGiftItems,
  countReturnedItems,
  countSoldItems,
  queryChannelTotals,
  queryDailySales,
  queryGiftCost,
  queryGiftItems,
  queryReturnedItems,
  queryTopSellers,
  queryTopSellerThumbnails,
  queryTotals,
  toChannelSales,
  toDailySales,
  toGiftItems,
  toGiftTotals,
  toReturnedItems,
  toProfitTotals,
  toReturnsTotals,
  toSalesTotals,
  toTopSellers,
} from "@/lib/reports";
import { expenseTotal, listReportExpenses, queryExpenseTotals } from "@/lib/expenses";
import {
  reportListQuerySchema,
  salesPeriodQuerySchema,
  salesReportQuerySchema,
  salesSummaryQuerySchema,
  soldItemsQuerySchema,
  type ReportListQuery,
  type SalesPeriodQuery,
  type SalesReportQuery,
  type SalesSummaryQuery,
  type SoldItemsQuery,
} from "@/validation/report";
import { DASHBOARD_DAILY_SALES_DAYS, REPORT_PERIODS } from "@/constants";
import type { DailySales, SalesPeriod, SalesReport, SalesSummary } from "@/types";

// Reports are gated on the screen they serve (report.view, dashboard.view), never on order.view (rule 19).
const router = Router();
router.use(requireAuth);

// GET /api/reports/sales-summary — today / this week / this month on the caller's clock.
router.get(
  "/sales-summary",
  requirePermission("dashboard.view"),
  validateQuery(salesSummaryQuerySchema),
  asyncHandler(async (req, res) => {
    const { tzOffset } = req.validatedQuery as SalesSummaryQuery;
    const canViewCost = can(req.user!, "product.viewCost");
    // One `now` for all three periods.
    const now = new Date();

    // Gifts and expenses feed only the Admin-only profit block, so they are skipped below it.
    const periods = await Promise.all(
      REPORT_PERIODS.map(async (period) => {
        const range = periodRange(period, tzOffset, now);
        const [totals, gifts, expenses] = await Promise.all([
          queryTotals(range),
          canViewCost ? queryGiftCost(range) : undefined,
          canViewCost ? queryExpenseTotals(range) : undefined,
        ]);
        return { totals, gifts, expenses };
      }),
    );

    const summary = REPORT_PERIODS.reduce((acc, period, index) => {
      const { totals, gifts, expenses } = periods[index];
      acc[period] = {
        totals: toSalesTotals(totals, canViewCost),
        ...(canViewCost ? { profit: toProfitTotals(totals, gifts, expenseTotal(expenses)) } : {}),
      };
      return acc;
    }, {} as SalesSummary);

    sendOk(res, summary);
  }),
);

// GET /api/reports/daily-sales — the dashboard's bars: revenue per local day, empty days included.
router.get(
  "/daily-sales",
  requirePermission("dashboard.view"),
  validateQuery(salesSummaryQuerySchema),
  asyncHandler(async (req, res) => {
    const { tzOffset } = req.validatedQuery as SalesSummaryQuery;
    const range = lastDaysRange(DASHBOARD_DAILY_SALES_DAYS, tzOffset);
    const rows = await queryDailySales(range, tzOffset);
    const daily: DailySales = toDailySales(rows, localDatesIn(range, tzOffset));
    sendOk(res, daily);
  }),
);

// GET /api/reports/sales?from=&to= — totals, returns, channels and best sellers, all aggregated in Postgres.
router.get(
  "/sales",
  requirePermission("report.view"),
  validateQuery(salesReportQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as SalesReportQuery;
    const canViewCost = can(req.user!, "product.viewCost");

    const range = pickedRange(query.from, query.to, query.tzOffset);

    const [totals, channels, topByRevenue, topByQuantity, gifts, expenses] = await Promise.all([
      queryTotals(range),
      queryChannelTotals(range),
      queryTopSellers(range, "revenue", query.topLimit),
      queryTopSellers(range, "quantity", query.topLimit),
      // Only used by the Admin-only profit block, but cheap enough to always fetch.
      queryGiftCost(range),
      queryExpenseTotals(range),
    ]);

    const thumbnails = await queryTopSellerThumbnails([...topByRevenue, ...topByQuantity]);

    const report: SalesReport = {
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
      totals: toSalesTotals(totals, canViewCost),
      returns: toReturnsTotals(totals),
      gifts: toGiftTotals(gifts, totals),
      byChannel: toChannelSales(channels, canViewCost),
      topByRevenue: toTopSellers(topByRevenue, canViewCost, thumbnails),
      topByQuantity: toTopSellers(topByQuantity, canViewCost, thumbnails),
    };

    // Sold/received/owed and gross/net, attached only for a role that may see cost.
    if (canViewCost) {
      report.profit = toProfitTotals(totals, gifts, expenseTotal(expenses));
    }

    sendOk(res, report);
  }),
);

// GET /api/reports/period?from=&to= — the Sales log's headline: sold, received, owed and returns.
router.get(
  "/period",
  requirePermission("sales.view"),
  validateQuery(salesPeriodQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as SalesPeriodQuery;
    const range = pickedRange(query.from, query.to, query.tzOffset);
    const [totals, gifts] = await Promise.all([queryTotals(range), queryGiftCost(range)]);
    const period: SalesPeriod = {
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
      totals: toSalesTotals(totals, can(req.user!, "product.viewCost")),
      returns: toReturnsTotals(totals),
      // At the catalogue price, not cost: a sales figure, so no product.viewCost.
      gifts: toGiftTotals(gifts, totals),
    };
    sendOk(res, period);
  }),
);

// GET /api/reports/sold-items?from=&to= — every product/variant sold in the range, net of returns, a page at a time.
router.get(
  "/sold-items",
  requirePermission("sales.view"),
  validateQuery(soldItemsQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as SoldItemsQuery;
    const range = pickedRange(query.from, query.to, query.tzOffset);
    const [total, rows] = await Promise.all([
      countSoldItems(range),
      queryTopSellers(range, query.sortBy, query.pageSize, (query.page - 1) * query.pageSize),
    ]);
    const thumbnails = await queryTopSellerThumbnails(rows);
    sendOk(res, toTopSellers(rows, can(req.user!, "product.viewCost"), thumbnails), {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  }),
);

// GET /api/reports/gift-items?from=&to= — what was given away in the range, a page at a time.
router.get(
  "/gift-items",
  requirePermission("sales.view"),
  validateQuery(reportListQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as ReportListQuery;
    const range = pickedRange(query.from, query.to, query.tzOffset);
    const [total, rows] = await Promise.all([
      countGiftItems(range),
      queryGiftItems(range, query.pageSize, (query.page - 1) * query.pageSize),
    ]);
    const thumbnails = await queryTopSellerThumbnails(rows);
    sendOk(res, toGiftItems(rows, thumbnails), {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  }),
);

// GET /api/reports/returned-items?from=&to= — the sale lines with pieces back, behind the returns card.
router.get(
  "/returned-items",
  requirePermission("report.view"),
  validateQuery(reportListQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as ReportListQuery;
    const range = pickedRange(query.from, query.to, query.tzOffset);
    const [total, rows] = await Promise.all([
      countReturnedItems(range),
      queryReturnedItems(range, query.pageSize, (query.page - 1) * query.pageSize),
    ]);
    const thumbnails = await queryTopSellerThumbnails(rows);
    sendOk(res, toReturnedItems(rows, thumbnails), {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  }),
);

// GET /api/reports/expenses?from=&to= — the expenses the profit statement subtracts, a page at a time.
router.get(
  "/expenses",
  requirePermission("report.view"),
  validateQuery(reportListQuerySchema),
  asyncHandler(async (req, res) => {
    const query = req.validatedQuery as ReportListQuery;
    const range = pickedRange(query.from, query.to, query.tzOffset);
    const { total, items } = await listReportExpenses(range, query.page, query.pageSize);
    sendOk(res, items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  }),
);

export default router;
