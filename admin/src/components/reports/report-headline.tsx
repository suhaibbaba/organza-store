"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, ShoppingBag, Tag, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/layout/stat-card";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { owedTotal } from "@/lib/report-figures";
import type { ReportHeadlineProps } from "@/types/report";

// Sold, received and owed always together, so sales never reads as cash in hand.
export function ReportHeadline({ totals, gifts, links = {}, showOrderDiscount = false }: ReportHeadlineProps) {
  const t = useTranslations("reports.totals");
  const tSales = useTranslations("sales.orderDiscount");
  const tFigures = useTranslations("figures");
  const formatMoney = useMoneyFormatter();

  return (
    <div
      className={cn("grid grid-cols-1 gap-3", showOrderDiscount ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3")}
      data-test-selector="reports-headline"
    >
      <StatCard
        name="sold"
        icon={ShoppingBag}
        label={tFigures("sold.label")}
        tooltip={tFigures("sold.help")}
        value={formatMoney(totals.revenue)}
        href={links.sold}
        linkLabel={t("openSold")}
        hint={
          <>
            {t("soldHint", { orders: totals.orderCount, items: totals.itemCount })}
            {/* Gifts are never sales; named beside them so what left the shop is all on one card. */}
            {gifts !== undefined && gifts.itemCount > 0 && (
              <span className="block" data-test-selector="sold-gifts">
                {t("soldGifts", { amount: formatMoney(gifts.value), items: gifts.itemCount })}
                <br />
                {t("soldWithGifts", { amount: formatMoney(gifts.soldWithGifts) })}
              </span>
            )}
          </>
        }
      />
      <StatCard
        name="received"
        icon={CircleCheck}
        tone="success"
        label={tFigures("received.label")}
        tooltip={tFigures("received.help")}
        value={formatMoney(totals.collectedRevenue)}
        href={links.received}
        linkLabel={t("openReceived")}
      />
      <StatCard
        name="owed"
        icon={Truck}
        tone="warning"
        label={tFigures("owed.label")}
        tooltip={tFigures("owed.help")}
        value={formatMoney(owedTotal(totals))}
        href={links.owed}
        linkLabel={t("openOwed")}
        hint={
          Number(totals.customerDebtAmount) > 0
            ? t("owedSplit", {
                courier: formatMoney(totals.pendingCollectionAmount),
                customers: formatMoney(totals.customerDebtAmount),
              })
            : totals.pendingCollectionOrderCount > 0
              ? t("owedOrders", { count: totals.pendingCollectionOrderCount })
              : undefined
        }
      />
      {showOrderDiscount && (
        <StatCard
          name="order-discount"
          icon={Tag}
          label={tSales("label")}
          value={formatMoney(totals.orderDiscountAmount)}
          hint={
            <>
              {tSales("hint")}
              {Number(totals.itemDiscountAmount) > 0 && (
                <span className="block" data-test-selector="order-discount-pieces">
                  {tSales("pieces", { amount: formatMoney(totals.itemDiscountAmount) })}
                </span>
              )}
            </>
          }
          href={links.discounts}
          linkLabel={tSales("open")}
        />
      )}
    </div>
  );
}
