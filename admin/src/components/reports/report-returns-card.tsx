"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { List, Undo2 } from "lucide-react";
import { Button, Typography } from "@store/ui";
import { DetailCard } from "@/components/layout/detail-card";
import { ReportFactRow } from "@/components/reports/report-fact-row";
import { ReportReturnsModal } from "@/components/reports/report-returns-modal";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import type { ReportReturnsCardProps } from "@/types/report";

// Refunds are money given back; an exchange gives none back, its new pieces are a sale of their own.
export function ReportReturnsCard({ returns, range }: ReportReturnsCardProps) {
  const t = useTranslations("reports.returns");
  const [open, setOpen] = useState(false);
  const formatMoney = useMoneyFormatter();

  return (
    <DetailCard icon={Undo2} title={t("title")} data-testid="report-returns">
      {returns.itemCount === 0 ? (
        <Typography variant="body" tone="muted" as="p">
          {t("empty")}
        </Typography>
      ) : (
        <>
          <Typography variant="small" tone="muted" as="p">
            {t("amountHelp")}
          </Typography>
          <dl className="flex flex-col divide-y divide-line">
            <ReportFactRow
              name="returns-refunded"
              label={t("refunded")}
              hint={t("refundedHint", { count: returns.refundedItemCount, orders: returns.refundedOrderCount })}
              value={formatMoney(returns.refundedAmount)}
            />
            <ReportFactRow
              name="returns-exchanged"
              label={t("exchanged")}
              hint={t("exchangedHint", { count: returns.exchangedItemCount, orders: returns.exchangedOrderCount })}
              value={formatMoney(returns.exchangedAmount)}
            />
          </dl>
          <Button
            variant="secondary"
            onClick={() => setOpen(true)}
            data-test-selector="report-returns-open"
            aria-haspopup="dialog"
            icon={<List className="size-4" aria-hidden="true" />}
            className="self-start"
          >
            {t("show")}
          </Button>
          <ReportReturnsModal open={open} onOpenChange={setOpen} range={range} />
        </>
      )}
    </DetailCard>
  );
}
