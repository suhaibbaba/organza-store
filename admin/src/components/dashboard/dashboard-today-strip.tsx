"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, ReceiptText, ShoppingBag, Truck } from "lucide-react";
import { can } from "@store/shared/lib/permissions";
import { StatCard } from "@/components/layout/stat-card";
import { useSession } from "@/components/providers/session-provider";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { DASHBOARD_RISE_STEP_MS } from "@/constants/dashboard";
import type { DashboardTodayStripProps } from "@/types/dashboard";
import { owedTotal } from "@/lib/report-figures";
import { toLocalDateString } from "@/lib/report-range";
import { periodFigureLinks } from "@/lib/figure-links";

const CARD_MOTION = "animate-rise transition duration-300 hover:-translate-y-0.5 hover:shadow-card-hover";

// Sold = received + still owed, always all three; the order count beside them.
export function DashboardTodayStrip({ today }: DashboardTodayStripProps) {
  const t = useTranslations("dashboard.today");
  const tFigures = useTranslations("figures");
  const formatMoney = useMoneyFormatter();
  const { user } = useSession();
  const { totals } = today;
  const todayDate = toLocalDateString(new Date());
  const todaysOrders = `/orders?${new URLSearchParams({ dateFrom: todayDate, dateTo: todayDate }).toString()}`;
  const links = periodFigureLinks(
    user,
    { from: todayDate, to: todayDate },
    { owedByCourier: Number(totals.pendingCollectionAmount) > 0 },
  );

  const delay = (index: number) => ({ animationDelay: `${(index + 1) * DASHBOARD_RISE_STEP_MS}ms` });

  return (
    <section aria-label={t("title")} className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        name="sold"
        icon={ShoppingBag}
        // The Sales log opens on today, so the card leads to the pieces behind its figure.
        {...(can(user, "sales.view") && { href: "/sales", linkLabel: t("openSales") })}
        label={t("soldLabel")}
        tooltip={tFigures("sold.help")}
        value={formatMoney(totals.revenue)}
        hint={t("pieces", { count: totals.itemCount })}
        className={CARD_MOTION}
        style={delay(0)}
      />
      <StatCard
        name="received"
        {...(links.received && { href: links.received, linkLabel: t("openReceived") })}
        tone="success"
        icon={CircleCheck}
        label={t("receivedLabel")}
        tooltip={tFigures("received.help")}
        value={formatMoney(totals.collectedRevenue)}
        hint={t("receivedHint")}
        className={CARD_MOTION}
        style={delay(1)}
      />
      <StatCard
        name="owed"
        {...(links.owed && { href: links.owed, linkLabel: t("openCollection") })}
        tone="warning"
        icon={Truck}
        label={t("owedLabel")}
        tooltip={tFigures("owed.help")}
        value={formatMoney(owedTotal(totals))}
        hint={
          Number(totals.customerDebtAmount) > 0
            ? t("owedSplit", {
                courier: formatMoney(totals.pendingCollectionAmount),
                customers: formatMoney(totals.customerDebtAmount),
              })
            : t("owedOrders", { count: totals.pendingCollectionOrderCount })
        }
        className={CARD_MOTION}
        style={delay(2)}
      />
      <StatCard
        name="orders"
        icon={ReceiptText}
        {...(can(user, "order.view") && { href: todaysOrders, linkLabel: t("openOrders") })}
        label={t("ordersLabel")}
        value={totals.orderCount}
        hint={t("averageHint", { amount: formatMoney(totals.averageOrderValue) })}
        className={CARD_MOTION}
        style={delay(3)}
      />
    </section>
  );
}
