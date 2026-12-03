"use client";

import { useLocale, useTranslations } from "next-intl";
import { StatCard, StatRow } from "@store/ui";
import { COLLECTION_OVERDUE_DAYS } from "@store/shared/constants/order";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { daysSince, formatDate } from "@/lib/format";
import { getTextDirection } from "@/constants/locale";
import type { AppLocale } from "@/i18n/routing";
import type { CollectionSummaryCardsProps } from "@/types/order";

// Amber, as courier money is never takings; each card narrows the list below to its group, the first shows all.
export function CollectionSummaryCards({ summary, active, onSelect }: CollectionSummaryCardsProps) {
  const t = useTranslations("orders.collection.summary");
  const locale = useLocale();
  const formatMoney = useMoneyFormatter();
  const oldest = summary.oldestCreatedAt;

  return (
    <StatRow cards={4} data-testid="collection-summary">
      <StatCard
        data-testid="stat-card-outstanding-total"
        onSelect={() => onSelect("all")}
        selected={active === "all"}
        actionLabel={t("showAll")}
        label={t("label")}
        icon="wallet"
        tone="warning"
        value={formatMoney(summary.amount)}
        caption={t("orders", { count: summary.orderCount })}
      />
      <StatCard
        data-testid="stat-card-with-courier"
        onSelect={() => onSelect("withCourier")}
        selected={active === "withCourier"}
        actionLabel={t("showWithCourier")}
        label={t("withCourier")}
        icon="send"
        value={formatMoney(summary.withCourierAmount)}
        caption={t("withCourierHint", { count: summary.withCourierCount })}
      />
      <StatCard
        data-testid="stat-card-not-shipped"
        onSelect={() => onSelect("notShipped")}
        selected={active === "notShipped"}
        actionLabel={t("showNotShipped")}
        label={t("notShipped")}
        icon="package"
        tone="neutral"
        value={formatMoney(summary.notShippedAmount)}
        caption={t("notShippedHint", { count: summary.notShippedCount })}
      />
      <StatCard
        data-testid="stat-card-oldest"
        onSelect={() => onSelect("overdue")}
        selected={active === "overdue"}
        actionLabel={t("showOverdue")}
        label={t("oldest")}
        icon="clock"
        tone={summary.overdueCount > 0 ? "danger" : "primary"}
        // The card sets figures left-to-right; a count with a word must follow the page's direction.
        value={
          oldest ? (
            <span dir={getTextDirection(locale as AppLocale)}>{t("oldestDays", { count: daysSince(oldest) })}</span>
          ) : (
            t("none")
          )
        }
        caption={
          oldest
            ? `${formatDate(oldest, locale)} · ${t("overdue", { count: summary.overdueCount, days: COLLECTION_OVERDUE_DAYS })}`
            : undefined
        }
      />
    </StatRow>
  );
}
