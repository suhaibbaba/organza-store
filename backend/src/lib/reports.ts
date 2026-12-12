import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { money, roundMoney, ZERO_MONEY } from "@/lib/money";
import { MARGIN_DECIMAL_PLACES, MONEY_DECIMAL_PLACES, ORDER_CHANNELS, SETTINGS_SINGLETON_ID } from "@/constants";
import type {
  ChannelAggregateRow,
  ChannelSales,
  DailySales,
  DailySalesRow,
  GiftAggregateRow,
  GiftItem,
  GiftItemRow,
  GiftTotals,
  ReturnedItem,
  ReturnedItemRow,
  OrderChannel,
  ProfitTotals,
  ReportRange,
  ReturnsTotals,
  SalesAggregateRow,
  SalesTotals,
  TopSeller,
  TopSellerRow,
} from "@/types";

// Sales & profit, computed by Postgres over order item snapshots: cancelled/deleted out, returns off revenue and cost.

// The shop's margin (Settings), as a SQL scalar. NULL = profit from cost prices; set = profit is that
// share of what was sold, and cost prices are not used at all (spec: "Default margin").
const DEFAULT_MARGIN = Prisma.sql`(SELECT s."defaultMarginPercent" FROM "Setting" s WHERE s.id = ${SETTINGS_SINGLETON_ID})`;

// What a unit cost, given what it sold for: the margin's complement when one is set, else its cost snapshot.
function unitCost(soldFor: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`CASE WHEN base.margin_percent IS NOT NULL
    THEN ${soldFor} * (1 - base.margin_percent / 100)
    ELSE COALESCE(base.snapshot_cost, 0) END`;
}

// The per-line view every aggregate reads (net of returns); exported so outstanding money is computed like revenue.
export function lineView(range: ReportRange | null): Prisma.Sql {
  const window = range ? Prisma.sql`AND o."createdAt" >= ${range.from} AND o."createdAt" < ${range.to}` : Prisma.empty;

  // collected_share: 1 when paid, 0 with the courier, and for a credit sale its paid part of what it is worth now.
  return Prisma.sql`
    SELECT base.*,
      -- Totals: against what was really paid, so the margin holds after every discount.
      ${unitCost(Prisma.sql`base.unit_net_price`)}  AS unit_cost,
      -- Per product: against its own price after its own discount, as the product lists show it.
      ${unitCost(Prisma.sql`base.unit_line_price`)} AS unit_line_cost,
      -- No cost and no margin to work from: counted at 0, which flatters profit.
      (base.snapshot_cost IS NULL AND base.margin_percent IS NULL) AS cost_missing,
      CASE base.payment_status
        WHEN 'COLLECTED' THEN 1::numeric
        WHEN 'PENDING_COLLECTION' THEN 0::numeric
        ELSE CASE WHEN base.order_net <= 0 THEN 1::numeric ELSE LEAST(base.paid_amount / base.order_net, 1) END
      END AS collected_share
    FROM (
    SELECT
      o.id            AS order_id,
      o.channel::text AS channel,
      o."onCredit"    AS on_credit,
      o."paidAmount"  AS paid_amount,
      o."paymentStatus"::text AS payment_status,
      o."paymentMethod"::text AS payment_method,
      o."createdAt"   AS created_at,
      -- When the money actually reached the shop. The cash drawer windows on
      -- this rather than on created_at: a courier order rung up in July but
      -- settled in August is August's cash.
      o."collectedAt" AS collected_at,
      oi."productId"  AS product_id,
      oi."variantId"  AS variant_id,
      oi.name         AS name,
      oi."variantName" AS variant_name,
      oi.sku          AS sku,
      (oi.quantity - oi."returnedQuantity")::numeric AS net_units,
      oi."returnedQuantity"::numeric                 AS returned_units,
      oi."exchangedQuantity"::numeric                AS exchanged_units,
      (o."exchangeOfOrderId" IS NOT NULL)            AS is_exchange,
      oi."unitPrice"                                 AS unit_gross_price,
      -- After the item's own discount, before any order discount: what a
      -- product is credited with in the per-product lists.
      (oi."lineTotal" / oi.quantity)                 AS unit_line_price,
      -- For the totals only: the order's net (total less returned pieces at their own price) shared over
      -- the kept pieces, so each order adds up to exactly what it is worth. Never shown per piece.
      (oi."lineTotal" / oi.quantity)
        * (CASE
             WHEN SUM((oi."lineTotal" / oi.quantity) * (oi.quantity - oi."returnedQuantity")) OVER (PARTITION BY o.id) = 0
             THEN 0
             ELSE GREATEST(o.total - SUM((oi."lineTotal" / oi.quantity) * oi."returnedQuantity") OVER (PARTITION BY o.id), 0)
                / SUM((oi."lineTotal" / oi.quantity) * (oi.quantity - oi."returnedQuantity")) OVER (PARTITION BY o.id)
           END) AS unit_net_price,
      oi."unitCost"               AS snapshot_cost,
      ${DEFAULT_MARGIN}           AS margin_percent,
      GREATEST(o.total - SUM((oi."lineTotal" / oi.quantity) * oi."returnedQuantity") OVER (PARTITION BY o.id), 0)
        AS order_net
    FROM "OrderItem" oi
    JOIN "Order" o ON o.id = oi."orderId"
    WHERE o."deletedAt" IS NULL
      AND o.status <> 'CANCELLED'::"OrderStatus"
      -- Gifts earn nothing, whole orders or single lines; they are a cost, counted by queryGiftCost below.
      AND o.type = 'SALE'::"OrderType"
      AND NOT oi.gift
      ${window}
    ) base
  `;
}

// The same reduction for GIFTS: their cost, and their value at the item's price (what the margin method charges).
function giftLineView(range: ReportRange | null): Prisma.Sql {
  const window = range ? Prisma.sql`AND o."createdAt" >= ${range.from} AND o."createdAt" < ${range.to}` : Prisma.empty;

  return Prisma.sql`
    SELECT
      o.id AS order_id,
      o."createdAt"   AS created_at,
      oi."productId"  AS product_id,
      oi."variantId"  AS variant_id,
      oi.name         AS name,
      oi."variantName" AS variant_name,
      (oi.quantity - oi."returnedQuantity")::numeric AS net_units,
      COALESCE(oi."unitCost", 0)                     AS unit_cost,
      -- A gift line is snapshotted at 0, so its price is the catalogue's: the
      -- variant's own, else the product's (rule 3), read now rather than at the gift.
      COALESCE(NULLIF(oi."unitPrice", 0), v."priceOverride", p."basePrice", 0) AS unit_price
    FROM "OrderItem" oi
    JOIN "Order" o ON o.id = oi."orderId"
    LEFT JOIN "Product" p ON p.id = oi."productId"
    LEFT JOIN "Variant" v ON v.id = oi."variantId"
    WHERE o."deletedAt" IS NULL
      AND o.status <> 'CANCELLED'::"OrderStatus"
      -- Every line of a GIFT order is a gift line too, so this covers both.
      AND oi.gift
      ${window}
  `;
}

// `orderCount` counts orders with something still sold, so a fully returned order adds nothing.
const TOTALS_COLUMNS = Prisma.sql`
  COUNT(DISTINCT order_id) FILTER (WHERE net_units > 0)            AS "orderCount",
  COALESCE(SUM(net_units), 0)                                      AS "itemCount",
  COALESCE(SUM(unit_net_price * net_units), 0)                     AS "revenue",
  -- Sold = received + with the courier + owed by customers on credit, always.
  COALESCE(SUM(unit_net_price * net_units * collected_share), 0)   AS "collectedRevenue",
  COALESCE(SUM(unit_net_price * net_units)
    FILTER (WHERE payment_status = 'PENDING_COLLECTION'), 0)       AS "pendingCollectionAmount",
  COUNT(DISTINCT order_id) FILTER (
    WHERE payment_status = 'PENDING_COLLECTION' AND net_units > 0) AS "pendingCollectionOrderCount",
  COALESCE(SUM(unit_net_price * net_units * (1 - collected_share))
    FILTER (WHERE payment_status = 'ON_CREDIT'), 0)                AS "customerDebtAmount",
  COUNT(DISTINCT order_id) FILTER (
    WHERE payment_status = 'ON_CREDIT' AND net_units > 0)          AS "customerDebtOrderCount",
  COALESCE(SUM(unit_gross_price * net_units), 0)                   AS "grossRevenue",
  COALESCE(SUM(unit_line_price * net_units), 0)                    AS "lineRevenue",
  COALESCE(SUM(unit_cost * net_units), 0)                          AS "cost",
  -- COGS on the part that has actually been paid for, so a "received only"
  -- profit is a real subtraction rather than an estimate.
  COALESCE(SUM(unit_cost * net_units * collected_share), 0)        AS "collectedCost",
  COUNT(*) FILTER (WHERE cost_missing AND net_units > 0)           AS "missingCostItems",
  COUNT(DISTINCT order_id) FILTER (WHERE returned_units > 0)       AS "returnedOrderCount",
  COALESCE(SUM(returned_units), 0)                                 AS "returnedItemCount",
  COALESCE(SUM(unit_line_price * returned_units), 0)               AS "returnedAmount",
  COUNT(DISTINCT order_id) FILTER (WHERE exchanged_units > 0)      AS "exchangedOrderCount",
  COALESCE(SUM(exchanged_units), 0)                                AS "exchangedItemCount",
  COALESCE(SUM(unit_line_price * exchanged_units), 0)              AS "exchangedAmount",
  COUNT(DISTINCT order_id) FILTER (
    WHERE returned_units > exchanged_units)                        AS "refundedOrderCount"
`;

// --- query runners -----------------------------------------------------

export async function queryTotals(range: ReportRange): Promise<SalesAggregateRow> {
  const rows = await prisma.$queryRaw<SalesAggregateRow[]>`
    WITH line AS (${lineView(range)})
    SELECT ${TOTALS_COLUMNS} FROM line
  `;
  return rows[0];
}

// What was given away in the range at cost; zeros, never nothing.
export async function queryGiftCost(range: ReportRange): Promise<GiftAggregateRow> {
  const rows = await prisma.$queryRaw<GiftAggregateRow[]>`
    WITH line AS (${giftLineView(range)})
    SELECT
      COUNT(DISTINCT order_id) FILTER (WHERE net_units > 0) AS "orderCount",
      COALESCE(SUM(net_units), 0)                           AS "itemCount",
      COALESCE(SUM(unit_cost * net_units), 0)               AS "cost",
      COALESCE(SUM(unit_price * net_units), 0)              AS "value",
      -- Read here so the profit statement knows which method it is stating.
      ${DEFAULT_MARGIN}                                     AS "marginPercent"
    FROM line
  `;
  return rows[0];
}

export async function queryChannelTotals(range: ReportRange): Promise<ChannelAggregateRow[]> {
  return prisma.$queryRaw<ChannelAggregateRow[]>`
    WITH line AS (${lineView(range)})
    SELECT channel AS "channel", ${TOTALS_COLUMNS}
    FROM line
    GROUP BY channel
  `;
}

// What was given away, per variant (or product), most valuable first — the gifts line of the profit statement.
export async function queryGiftItems(range: ReportRange, limit: number, offset: number): Promise<GiftItemRow[]> {
  return prisma.$queryRaw<GiftItemRow[]>`
    WITH line AS (${giftLineView(range)})
    SELECT
      product_id AS "productId",
      variant_id AS "variantId",
      (ARRAY_AGG(name ORDER BY created_at DESC))[1]         AS "name",
      (ARRAY_AGG(variant_name ORDER BY created_at DESC))[1] AS "variantName",
      SUM(net_units)                                        AS "quantity",
      SUM(unit_price * net_units)                           AS "value"
    FROM line
    GROUP BY product_id, variant_id
    HAVING SUM(net_units) > 0
    ORDER BY "value" DESC, "quantity" DESC, product_id, variant_id
    LIMIT ${limit} OFFSET ${offset}
  `;
}

export async function countGiftItems(range: ReportRange): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    WITH line AS (${giftLineView(range)})
    SELECT COUNT(*) AS "count" FROM (
      SELECT 1 FROM line GROUP BY product_id, variant_id HAVING SUM(net_units) > 0
    ) given
  `;
  return Number(rows[0]?.count ?? 0);
}

// Every sale line in the range with pieces back from it, newest sale first — what the returns card adds up.
export async function queryReturnedItems(
  range: ReportRange,
  limit: number,
  offset: number,
): Promise<ReturnedItemRow[]> {
  return prisma.$queryRaw<ReturnedItemRow[]>`
    WITH line AS (${lineView(range)})
    SELECT
      line.order_id        AS "orderId",
      o."orderNumber"      AS "orderNumber",
      line.created_at      AS "soldAt",
      line.product_id      AS "productId",
      line.variant_id      AS "variantId",
      line.name            AS "name",
      line.variant_name    AS "variantName",
      line.returned_units  AS "returnedQuantity",
      line.exchanged_units AS "exchangedQuantity",
      line.unit_line_price * line.returned_units AS "amount"
    FROM line
    JOIN "Order" o ON o.id = line.order_id
    WHERE line.returned_units > 0
    ORDER BY line.created_at DESC, o."orderNumber" DESC, line.product_id, line.variant_id
    LIMIT ${limit} OFFSET ${offset}
  `;
}

export async function countReturnedItems(range: ReportRange): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    WITH line AS (${lineView(range)})
    SELECT COUNT(*) AS "count" FROM line WHERE returned_units > 0
  `;
  return Number(rows[0]?.count ?? 0);
}

// Best sellers per variant (or product), named from the newest snapshot so a rename does not split rows.
export async function queryTopSellers(
  range: ReportRange,
  by: "revenue" | "quantity",
  limit: number,
  offset = 0,
): Promise<TopSellerRow[]> {
  const orderBy = by === "revenue" ? Prisma.sql`"revenue" DESC` : Prisma.sql`"quantity" DESC`;
  return prisma.$queryRaw<TopSellerRow[]>`
    WITH line AS (${lineView(range)})
    SELECT
      product_id AS "productId",
      variant_id AS "variantId",
      (ARRAY_AGG(name ORDER BY created_at DESC))[1]         AS "name",
      (ARRAY_AGG(variant_name ORDER BY created_at DESC))[1] AS "variantName",
      (ARRAY_AGG(sku ORDER BY created_at DESC))[1]          AS "sku",
      SUM(net_units)                                        AS "quantity",
      SUM(unit_gross_price * net_units)                     AS "grossRevenue",
      -- Item discounts only: an order discount is shown once, on the totals,
      -- rather than spread over the pieces as fractions nobody charged.
      SUM(unit_line_price * net_units)                      AS "revenue",
      SUM(unit_line_cost * net_units)                       AS "cost"
    FROM line
    GROUP BY product_id, variant_id
    HAVING SUM(net_units) > 0
    ORDER BY ${orderBy}, "quantity" DESC, product_id, variant_id
    LIMIT ${limit} OFFSET ${offset}
  `;
}

// How many rows queryTopSellers can page through, for the Sales log's pagination.
export async function countSoldItems(range: ReportRange): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    WITH line AS (${lineView(range)})
    SELECT COUNT(*) AS "count" FROM (
      SELECT 1 FROM line GROUP BY product_id, variant_id HAVING SUM(net_units) > 0
    ) sold
  `;
  return Number(rows[0]?.count ?? 0);
}

// Revenue per viewer-local day, grouped on the shifted clock so a 23:30 sale stays on its own day.
export async function queryDailySales(range: ReportRange, tzOffset: number): Promise<DailySalesRow[]> {
  return prisma.$queryRaw<DailySalesRow[]>`
    WITH line AS (${lineView(range)})
    SELECT
      to_char(created_at + make_interval(mins => ${tzOffset}::int), 'YYYY-MM-DD') AS "date",
      COUNT(DISTINCT order_id) FILTER (WHERE net_units > 0)                      AS "orderCount",
      COALESCE(SUM(unit_net_price * net_units), 0)                               AS "revenue"
    FROM line
    GROUP BY 1
  `;
}

// --- serialization -----------------------------------------------------

function decimal(value: Prisma.Decimal | null): Prisma.Decimal {
  return value === null || value === undefined ? ZERO_MONEY() : money(value);
}

function amount(value: Prisma.Decimal | null): string {
  return roundMoney(decimal(value)).toFixed(MONEY_DECIMAL_PLACES);
}

// profit / revenue as a percentage; null with no sales, since 0% would read as a loss.
function marginOf(revenue: Prisma.Decimal, profit: Prisma.Decimal): string | null {
  if (revenue.isZero()) {
    return null;
  }
  return profit
    .div(revenue)
    .mul(100)
    .toDecimalPlaces(MARGIN_DECIMAL_PLACES, Prisma.Decimal.ROUND_HALF_UP)
    .toFixed(MARGIN_DECIMAL_PLACES);
}

// `canViewCost` gates cost/profit/margin (rule 19): left out of the response, not zeroed.
export function toSalesTotals(row: SalesAggregateRow | undefined, canViewCost: boolean): SalesTotals {
  const orderCount = Number(row?.orderCount ?? 0);
  const revenue = roundMoney(decimal(row?.revenue ?? null));
  const grossRevenue = roundMoney(decimal(row?.grossRevenue ?? null));
  const lineRevenue = roundMoney(decimal(row?.lineRevenue ?? null));

  const totals: SalesTotals = {
    orderCount,
    itemCount: Number(decimal(row?.itemCount ?? null)),
    revenue: revenue.toFixed(MONEY_DECIMAL_PLACES),
    // Sold versus paid for: sales figures, not costs, so they need no product.viewCost.
    collectedRevenue: amount(row?.collectedRevenue ?? null),
    pendingCollectionAmount: amount(row?.pendingCollectionAmount ?? null),
    pendingCollectionOrderCount: Number(row?.pendingCollectionOrderCount ?? 0),
    customerDebtAmount: amount(row?.customerDebtAmount ?? null),
    customerDebtOrderCount: Number(row?.customerDebtOrderCount ?? 0),
    discountAmount: roundMoney(grossRevenue.sub(revenue)).toFixed(MONEY_DECIMAL_PLACES),
    itemDiscountAmount: roundMoney(grossRevenue.sub(lineRevenue)).toFixed(MONEY_DECIMAL_PLACES),
    orderDiscountAmount: roundMoney(lineRevenue.sub(revenue)).toFixed(MONEY_DECIMAL_PLACES),
    averageOrderValue: (orderCount === 0 ? ZERO_MONEY() : roundMoney(revenue.div(orderCount))).toFixed(
      MONEY_DECIMAL_PLACES,
    ),
  };

  if (canViewCost) {
    const cost = roundMoney(decimal(row?.cost ?? null));
    const profit = roundMoney(revenue.sub(cost));
    totals.cost = cost.toFixed(MONEY_DECIMAL_PLACES);
    totals.profit = profit.toFixed(MONEY_DECIMAL_PLACES);
    totals.margin = marginOf(revenue, profit);
    totals.missingCostItems = Number(row?.missingCostItems ?? 0);
  }

  return totals;
}

// Sold/received/owed. From cost prices: gross = sold − COGS, net = gross − expenses − gifts at cost.
// With the shop's margin m: net = (sold − gifts at the item's price − expenses) × m, and the same for received.
export function toProfitTotals(
  row: SalesAggregateRow | undefined,
  gifts: GiftAggregateRow | undefined,
  expenses: Prisma.Decimal,
): ProfitTotals {
  const sold = roundMoney(decimal(row?.revenue ?? null));
  const received = roundMoney(decimal(row?.collectedRevenue ?? null));
  const cogs = roundMoney(decimal(row?.cost ?? null));
  const receivedCogs = roundMoney(decimal(row?.collectedCost ?? null));
  const marginPercent = gifts?.marginPercent ?? null;
  const share = marginPercent === null ? null : money(marginPercent).div(100);
  // Margin method: a gift is worth what it would have sold for. Cost method: what it cost.
  const giftCost = roundMoney(decimal((share === null ? gifts?.cost : gifts?.value) ?? null));
  const spent = roundMoney(expenses);

  const grossProfit = roundMoney(sold.sub(cogs));
  const receivedGrossProfit = roundMoney(received.sub(receivedCogs));
  // Everything paid out (till or transfer) plus what was given away.
  const overheads = roundMoney(spent.add(giftCost));
  // The margin method's base: what is left of the sales once gifts and expenses are taken off.
  const marginBase = share === null ? null : roundMoney(sold.sub(overheads));
  const receivedMarginBase = share === null ? null : roundMoney(received.sub(overheads));
  const netProfit =
    share === null || marginBase === null ? roundMoney(grossProfit.sub(overheads)) : roundMoney(marginBase.mul(share));
  const receivedNetProfit =
    share === null || receivedMarginBase === null
      ? roundMoney(receivedGrossProfit.sub(overheads))
      : roundMoney(receivedMarginBase.mul(share));

  return {
    sold: sold.toFixed(MONEY_DECIMAL_PLACES),
    received: received.toFixed(MONEY_DECIMAL_PLACES),
    // Stated, not left as a subtraction: what the delivery company still holds is what the shop chases.
    owed: amount(row?.pendingCollectionAmount ?? null),
    owedOrderCount: Number(row?.pendingCollectionOrderCount ?? 0),
    customerDebt: amount(row?.customerDebtAmount ?? null),
    customerDebtOrderCount: Number(row?.customerDebtOrderCount ?? 0),

    cogs: cogs.toFixed(MONEY_DECIMAL_PLACES),
    receivedCogs: receivedCogs.toFixed(MONEY_DECIMAL_PLACES),
    expenses: spent.toFixed(MONEY_DECIMAL_PLACES),
    giftCost: giftCost.toFixed(MONEY_DECIMAL_PLACES),
    overheads: overheads.toFixed(MONEY_DECIMAL_PLACES),

    grossProfit: grossProfit.toFixed(MONEY_DECIMAL_PLACES),
    netProfit: netProfit.toFixed(MONEY_DECIMAL_PLACES),
    receivedGrossProfit: receivedGrossProfit.toFixed(MONEY_DECIMAL_PLACES),
    receivedNetProfit: receivedNetProfit.toFixed(MONEY_DECIMAL_PLACES),

    marginPercent: marginPercent === null ? null : amount(marginPercent),
    marginBase: marginBase === null ? null : marginBase.toFixed(MONEY_DECIMAL_PLACES),
    receivedMarginBase: receivedMarginBase === null ? null : receivedMarginBase.toFixed(MONEY_DECIMAL_PLACES),

    // What the shop keeps out of what it sold, after everything.
    netMargin: marginOf(sold, netProfit),

    missingCostItems: Number(row?.missingCostItems ?? 0),
  };
}

export function toReturnsTotals(row: SalesAggregateRow | undefined): ReturnsTotals {
  return {
    orderCount: Number(row?.returnedOrderCount ?? 0),
    itemCount: Number(decimal(row?.returnedItemCount ?? null)),
    amount: amount(row?.returnedAmount ?? null),
    refundedOrderCount: Number(row?.refundedOrderCount ?? 0),
    refundedItemCount: Number(decimal(row?.returnedItemCount ?? null).sub(decimal(row?.exchangedItemCount ?? null))),
    refundedAmount: amount(decimal(row?.returnedAmount ?? null).sub(decimal(row?.exchangedAmount ?? null))),
    exchangedOrderCount: Number(row?.exchangedOrderCount ?? 0),
    exchangedItemCount: Number(decimal(row?.exchangedItemCount ?? null)),
    exchangedAmount: amount(row?.exchangedAmount ?? null),
  };
}

// Every channel is listed, even with zero sales — a missing row reads as a bug.
export function toChannelSales(rows: ChannelAggregateRow[], canViewCost: boolean): ChannelSales[] {
  const byChannel = new Map(rows.map((row) => [row.channel, row]));
  return ORDER_CHANNELS.map((channel) => ({
    channel: channel as OrderChannel,
    ...toSalesTotals(byChannel.get(channel), canViewCost),
  }));
}

// A variant's own first photo, else its product's (as on order lines); one query for every ranked line.
export async function queryTopSellerThumbnails(
  rows: readonly Pick<TopSellerRow, "productId" | "variantId">[],
): Promise<Map<string, string>> {
  const productIds = [...new Set(rows.flatMap((row) => (row.productId ? [row.productId] : [])))];
  const variantIds = [...new Set(rows.flatMap((row) => (row.variantId ? [row.variantId] : [])))];
  if (productIds.length === 0 && variantIds.length === 0) {
    return new Map();
  }
  const images = await prisma.productImage.findMany({
    where: { OR: [{ variantId: { in: variantIds } }, { productId: { in: productIds }, variantId: null }] },
    orderBy: { sortOrder: "asc" },
    select: { productId: true, variantId: true, thumbnailUrl: true },
  });
  const thumbnails = new Map<string, string>();
  for (const image of images) {
    const key = image.variantId ?? image.productId;
    if (key && !thumbnails.has(key)) {
      thumbnails.set(key, image.thumbnailUrl);
    }
  }
  return thumbnails;
}

export function toTopSellers(rows: TopSellerRow[], canViewCost: boolean, thumbnails: Map<string, string>): TopSeller[] {
  return rows.map((row) => {
    const revenue = roundMoney(decimal(row.revenue));
    const grossRevenue = roundMoney(decimal(row.grossRevenue));
    const seller: TopSeller = {
      productId: row.productId,
      variantId: row.variantId,
      name: (row.name ?? {}) as TopSeller["name"],
      variantName: (row.variantName ?? null) as TopSeller["variantName"],
      sku: row.sku,
      thumbnailUrl:
        (row.variantId ? thumbnails.get(row.variantId) : undefined) ??
        (row.productId ? thumbnails.get(row.productId) : undefined) ??
        null,
      quantity: Number(decimal(row.quantity)),
      grossRevenue: grossRevenue.toFixed(MONEY_DECIMAL_PLACES),
      discountAmount: roundMoney(grossRevenue.sub(revenue)).toFixed(MONEY_DECIMAL_PLACES),
      revenue: revenue.toFixed(MONEY_DECIMAL_PLACES),
    };
    if (canViewCost) {
      seller.profit = roundMoney(revenue.sub(decimal(row.cost))).toFixed(MONEY_DECIMAL_PLACES);
    }
    return seller;
  });
}

// Gifts beside the sales they are not part of: valued at the catalogue price, plus the two added together.
export function toGiftTotals(gifts: GiftAggregateRow | undefined, totals: SalesAggregateRow | undefined): GiftTotals {
  const value = roundMoney(decimal(gifts?.value ?? null));
  const sold = roundMoney(decimal(totals?.revenue ?? null));
  return {
    orderCount: Number(gifts?.orderCount ?? 0),
    itemCount: Number(decimal(gifts?.itemCount ?? null)),
    value: value.toFixed(MONEY_DECIMAL_PLACES),
    soldWithGifts: roundMoney(sold.add(value)).toFixed(MONEY_DECIMAL_PLACES),
  };
}

export function toReturnedItems(rows: ReturnedItemRow[], thumbnails: Map<string, string>): ReturnedItem[] {
  return rows.map((row) => ({
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    soldAt: row.soldAt.toISOString(),
    productId: row.productId,
    variantId: row.variantId,
    name: (row.name ?? {}) as ReturnedItem["name"],
    variantName: (row.variantName ?? null) as ReturnedItem["variantName"],
    thumbnailUrl:
      (row.variantId ? thumbnails.get(row.variantId) : undefined) ??
      (row.productId ? thumbnails.get(row.productId) : undefined) ??
      null,
    returnedQuantity: Number(decimal(row.returnedQuantity)),
    exchangedQuantity: Number(decimal(row.exchangedQuantity)),
    amount: amount(row.amount),
  }));
}

export function toGiftItems(rows: GiftItemRow[], thumbnails: Map<string, string>): GiftItem[] {
  return rows.map((row) => {
    const quantity = decimal(row.quantity);
    const value = roundMoney(decimal(row.value));
    return {
      productId: row.productId,
      variantId: row.variantId,
      name: (row.name ?? {}) as GiftItem["name"],
      variantName: (row.variantName ?? null) as GiftItem["variantName"],
      thumbnailUrl:
        (row.variantId ? thumbnails.get(row.variantId) : undefined) ??
        (row.productId ? thumbnails.get(row.productId) : undefined) ??
        null,
      quantity: Number(quantity),
      unitPrice: (quantity.isZero() ? ZERO_MONEY() : roundMoney(value.div(quantity))).toFixed(MONEY_DECIMAL_PLACES),
      value: value.toFixed(MONEY_DECIMAL_PLACES),
    };
  });
}

// Every date in the window gets a bar, a day without sales included.
export function toDailySales(rows: DailySalesRow[], dates: string[]): DailySales {
  const byDate = new Map(rows.map((row) => [row.date, row]));
  return {
    days: dates.map((date) => {
      const row = byDate.get(date);
      return { date, revenue: amount(row?.revenue ?? null), orderCount: Number(row?.orderCount ?? 0) };
    }),
  };
}
