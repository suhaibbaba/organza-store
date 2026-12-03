"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState, Modal, Skeleton, Table, Typography, type Column } from "@store/ui";
import { DEFAULT_PAGE } from "@store/shared/constants/pagination";
import { ReportError } from "@/components/reports/report-states";
import { useReportExpensesQuery } from "@/hooks/use-report-lists";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { localize } from "@/lib/i18n-content";
import { formatDate } from "@/lib/format";
import { REPORT_LIST_PAGE_SIZE } from "@/constants/reports";
import type { ReportExpense, ReportListModalProps } from "@/types/report";

// What the expenses line adds up: every approved expense dated in the period, newest first.
export function ReportExpensesModal({ open, onOpenChange, range }: ReportListModalProps) {
  const t = useTranslations("reports.expensesList");
  const locale = useLocale();
  const formatMoney = useMoneyFormatter();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const list = useReportExpensesQuery(range.from, range.to, page, REPORT_LIST_PAGE_SIZE, open);

  const columns: Column<ReportExpense>[] = [
    {
      key: "category",
      header: "reports.expensesList.category",
      primary: true,
      className: "min-w-[12rem]",
      render: (expense) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <Typography variant="body" as="span">
            {localize(expense.category, locale)}
          </Typography>
          {expense.note && (
            <Typography variant="small" tone="muted" as="span">
              {expense.note}
            </Typography>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "reports.expensesList.date",
      render: (expense) => <span className="whitespace-nowrap tabular-nums">{formatDate(expense.date, locale)}</span>,
    },
    {
      key: "paidFrom",
      header: "reports.expensesList.paidFrom",
      render: (expense) => (expense.paidInCash ? t("fromTill") : t("notFromTill")),
    },
    {
      key: "amount",
      header: "reports.expensesList.amount",
      align: "numeric",
      render: (expense) => (
        <Typography variant="body" weight="semibold" as="span" className="whitespace-nowrap tabular-nums">
          {formatMoney(expense.amount)}
        </Typography>
      ),
    },
  ];

  function renderBody() {
    if (list.isError) {
      return <ReportError error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (!list.data) {
      return <Skeleton className="h-64 rounded-card" />;
    }
    if (list.data.items.length === 0) {
      return <EmptyState data-testid="report-expenses-empty" icon="wallet" title="reports.expensesList.empty" />;
    }
    const meta = list.data.meta;
    return (
      <Table
        data-testid="report-expense"
        columns={columns}
        rows={list.data.items}
        rowKey={(expense) => expense.id}
        isRefreshing={list.isFetching}
        {...(meta && {
          pagination: {
            "data-testid": "report-expenses-pagination",
            page: meta.page,
            totalPages: Math.max(meta.totalPages, 1),
            onPageChange: setPage,
          },
        })}
      />
    );
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setPage(DEFAULT_PAGE);
        }
      }}
      data-testid="report-expenses-modal"
      size="lg"
      title="reports.expensesList.title"
      description="reports.expensesList.description"
    >
      {open && renderBody()}
    </Modal>
  );
}
