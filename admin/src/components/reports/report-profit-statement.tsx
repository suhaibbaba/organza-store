"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Calculator, ExternalLink, List } from "lucide-react";
import { Alert, Badge, Typography } from "@store/ui";
import { DetailCard } from "@/components/layout/detail-card";
import { ReportExpensesModal } from "@/components/reports/report-expenses-modal";
import { ReportGiftsModal } from "@/components/reports/report-gifts-modal";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ReportProfitStatementProps, StatementRowProps } from "@/types/report";

const SIGNS = { minus: "−", equals: "=" } as const;

// A line that adds something up is the way in to it: a list in a modal, or a page in a new tab.
const OPENABLE_ROW =
  "-mx-3 min-h-11 rounded-control px-3 text-start transition-colors hover:bg-sunken focus-darken cursor-pointer";

function StatementRow({ label, amount, sign, emphasis, name, onOpen, href, openLabel }: StatementRowProps) {
  const formatMoney = useMoneyFormatter();
  const isTotal = emphasis === "total";
  const openable = onOpen !== undefined || href !== undefined;
  const OpenIcon = href !== undefined ? ExternalLink : List;
  const className = cn(
    "flex items-baseline gap-3 py-2.5",
    emphasis === "subtotal" && "border-t border-line",
    isTotal && "-mx-3 mt-1 rounded-control bg-primary-50 px-3",
    openable && OPENABLE_ROW,
  );

  const content: ReactNode = (
    <>
      <Typography variant="body" tone="muted" as="span" aria-hidden="true" className="w-3 shrink-0 text-center">
        {sign ? SIGNS[sign] : ""}
      </Typography>
      <Typography
        variant="body"
        weight={emphasis ? "semibold" : "regular"}
        as="span"
        className={cn("min-w-0 flex-1", openable && "text-primary-700 underline decoration-dotted underline-offset-4")}
      >
        {label}
      </Typography>
      {/* A loss keeps its minus before the number in Arabic too. */}
      <Typography
        variant={isTotal ? "h2" : "body"}
        weight={emphasis ? "semibold" : "regular"}
        as="span"
        className="shrink-0 tabular-nums"
        dir={Number(amount) < 0 ? "ltr" : undefined}
      >
        {formatMoney(amount)}
      </Typography>
      {openable && <OpenIcon className="size-4 shrink-0 self-center text-ink-muted" aria-hidden="true" />}
    </>
  );

  const selector = `report-statement-${name}`;
  if (href !== undefined) {
    return (
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-test-selector={selector}
        aria-label={openLabel}
        className={className}
      >
        {content}
      </Link>
    );
  }
  if (onOpen !== undefined) {
    return (
      <button
        type="button"
        onClick={onOpen}
        data-test-selector={selector}
        aria-label={openLabel}
        aria-haspopup="dialog"
        className={cn(className, "w-full")}
      >
        {content}
      </button>
    );
  }
  return (
    <div data-test-selector={selector} className={className}>
      {content}
    </div>
  );
}

// Adds down to net profit, then again for money received only: a good month and a paid-for month differ.
// With the shop's margin set it states that method instead: (sold − gifts − expenses) × margin.
export function ReportProfitStatement({ profit, range }: ReportProfitStatementProps) {
  const t = useTranslations("reports.statement");
  const tTotals = useTranslations("reports.totals");
  const marginShare = profit.marginPercent === null ? null : Number(profit.marginPercent) / 100;
  const [openList, setOpenList] = useState<"gifts" | "expenses" | null>(null);
  // The Sales log for the same dates, in a new tab so the report stays where it was.
  const salesHref = `/sales?${new URLSearchParams({ preset: "custom", from: range.from, to: range.to }).toString()}`;
  const soldRow = { href: salesHref, openLabel: t("openSold") };
  const giftsRow = { onOpen: () => setOpenList("gifts"), openLabel: t("openGifts") };
  const expensesRow = { onOpen: () => setOpenList("expenses"), openLabel: t("openExpenses") };

  return (
    <DetailCard
      icon={Calculator}
      title={t("title")}
      data-testid="report-profit"
      action={
        // The margin method's rate is the shop's own figure; net ÷ sold would read lower, since gifts and
        // expenses come off before the rate is applied.
        marginShare !== null ? (
          <Badge tone="success" data-testid="report-profit-margin">
            {t("margin", { value: marginShare })}
          </Badge>
        ) : (
          profit.netMargin !== null && (
            <Badge tone={Number(profit.netMargin) < 0 ? "danger" : "success"} data-testid="report-profit-margin">
              {t("margin", { value: Number(profit.netMargin) / 100 })}
            </Badge>
          )
        )
      }
    >
      <Typography variant="small" tone="muted" as="p">
        {marginShare === null ? t("help") : t("marginHelp")}
      </Typography>

      {marginShare === null || profit.marginBase === null ? (
        <div className="flex flex-col">
          <StatementRow name="sold" label={t("sold")} amount={profit.sold} {...soldRow} />
          <StatementRow name="cogs" label={t("cogs")} amount={profit.cogs} sign="minus" />
          <StatementRow name="gross" label={t("gross")} amount={profit.grossProfit} sign="equals" emphasis="subtotal" />
          <StatementRow name="expenses" label={t("expenses")} amount={profit.expenses} sign="minus" {...expensesRow} />
          <StatementRow name="gifts" label={t("gifts")} amount={profit.giftCost} sign="minus" {...giftsRow} />
          <StatementRow name="net" label={t("net")} amount={profit.netProfit} sign="equals" emphasis="total" />
        </div>
      ) : (
        <div className="flex flex-col">
          <StatementRow name="sold" label={t("sold")} amount={profit.sold} {...soldRow} />
          <StatementRow name="gifts" label={t("giftsAtPrice")} amount={profit.giftCost} sign="minus" {...giftsRow} />
          <StatementRow name="expenses" label={t("expenses")} amount={profit.expenses} sign="minus" {...expensesRow} />
          <StatementRow
            name="margin-base"
            label={t("marginBase")}
            amount={profit.marginBase}
            sign="equals"
            emphasis="subtotal"
          />
          <StatementRow
            name="net"
            label={t("marginNet", { value: marginShare })}
            amount={profit.netProfit}
            sign="equals"
            emphasis="total"
          />
        </div>
      )}

      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <Typography variant="h4" as="h3">
          {t("receivedTitle")}
        </Typography>
        <Typography variant="small" tone="muted" as="p">
          {t("receivedHint")}
        </Typography>
        {marginShare === null || profit.receivedMarginBase === null ? (
          <div className="flex flex-col">
            <StatementRow name="received" label={t("receivedSold")} amount={profit.received} />
            <StatementRow name="received-cogs" label={t("receivedCogs")} amount={profit.receivedCogs} sign="minus" />
            <StatementRow
              name="received-gross"
              label={t("receivedGross")}
              amount={profit.receivedGrossProfit}
              sign="equals"
              emphasis="subtotal"
            />
            <StatementRow name="received-overheads" label={t("overheads")} amount={profit.overheads} sign="minus" />
            <StatementRow
              name="received-net"
              label={t("receivedNet")}
              amount={profit.receivedNetProfit}
              sign="equals"
              emphasis="total"
            />
          </div>
        ) : (
          <div className="flex flex-col">
            <StatementRow name="received" label={t("receivedSold")} amount={profit.received} />
            <StatementRow name="received-overheads" label={t("overheads")} amount={profit.overheads} sign="minus" />
            <StatementRow
              name="received-margin-base"
              label={t("marginBase")}
              amount={profit.receivedMarginBase}
              sign="equals"
              emphasis="subtotal"
            />
            <StatementRow
              name="received-net"
              label={t("marginNet", { value: marginShare })}
              amount={profit.receivedNetProfit}
              sign="equals"
              emphasis="total"
            />
          </div>
        )}
      </div>

      {/* Profit is only as honest as the costs behind it. */}
      {profit.missingCostItems > 0 && (
        <Alert tone="warning" data-testid="report-missing-cost">
          {tTotals("missingCost", { count: profit.missingCostItems })}
        </Alert>
      )}
      <ReportGiftsModal
        open={openList === "gifts"}
        onOpenChange={(open) => setOpenList(open ? "gifts" : null)}
        range={range}
      />
      <ReportExpensesModal
        open={openList === "expenses"}
        onOpenChange={(open) => setOpenList(open ? "expenses" : null)}
        range={range}
      />
    </DetailCard>
  );
}
