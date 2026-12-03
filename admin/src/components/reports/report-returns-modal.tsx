"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState, Modal, Skeleton, Table, Typography, type Column } from "@store/ui";
import { DEFAULT_PAGE } from "@store/shared/constants/pagination";
import { ProductImage } from "@/components/products/product-image";
import { ReportError } from "@/components/reports/report-states";
import { useReturnedItemsQuery } from "@/hooks/use-report-lists";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { localize } from "@/lib/i18n-content";
import { REPORT_LIST_PAGE_SIZE, REPORT_THUMB_SIZES } from "@/constants/reports";
import type { ReportListModalProps, ReturnedItem } from "@/types/report";

function returnedKey(item: ReturnedItem): string {
  return `${item.orderId}-${item.productId ?? "none"}-${item.variantId ?? "none"}`;
}

// What the returns card adds up: each sale line with pieces back, swapped or refunded, linked to its order.
export function ReportReturnsModal({ open, onOpenChange, range }: ReportListModalProps) {
  const t = useTranslations("reports.returnsList");
  const locale = useLocale();
  const formatMoney = useMoneyFormatter();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const list = useReturnedItemsQuery(range.from, range.to, page, REPORT_LIST_PAGE_SIZE, open);

  const columns: Column<ReturnedItem>[] = [
    {
      key: "product",
      header: "reports.returnsList.product",
      primary: true,
      className: "min-w-[12rem]",
      render: (item) => (
        <div className="flex items-start gap-3">
          <ProductImage
            src={item.thumbnailUrl}
            alt=""
            className="size-14 shrink-0 rounded-control md:size-12"
            sizes={REPORT_THUMB_SIZES}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <Typography variant="body" as="span">
              {localize(item.name, locale)}
            </Typography>
            {item.variantName && (
              <Typography variant="small" tone="muted" as="span">
                {localize(item.variantName, locale)}
              </Typography>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "order",
      header: "reports.returnsList.order",
      render: (item) => (
        <div className="flex flex-col gap-0.5">
          <Link
            href={`/orders/${item.orderId}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("openOrder", { number: item.orderNumber })}
            data-test-selector={`report-returned-order-${item.orderId}`}
            className="self-start rounded-control text-value text-primary-700 underline decoration-dotted underline-offset-4 focus-link"
          >
            {t("orderNumber", { number: item.orderNumber })}
          </Link>
          <Typography variant="small" tone="muted" as="span">
            {t("soldOn", { date: formatDate(item.soldAt, locale) })}
          </Typography>
        </div>
      ),
    },
    {
      key: "quantity",
      header: "reports.returnsList.quantity",
      align: "numeric",
      render: (item) => <span className="tabular-nums">{item.returnedQuantity}</span>,
    },
    {
      key: "kind",
      header: "reports.returnsList.kind",
      render: (item) => {
        const refunded = item.returnedQuantity - item.exchangedQuantity;
        return (
          <div className="flex flex-col gap-0.5">
            {item.exchangedQuantity > 0 && (
              <Typography variant="small" as="span">
                {t("exchanged", { count: item.exchangedQuantity })}
              </Typography>
            )}
            {refunded > 0 && (
              <Typography variant="small" as="span">
                {t("refunded", { count: refunded })}
              </Typography>
            )}
          </div>
        );
      },
    },
    {
      key: "amount",
      header: "reports.returnsList.amount",
      align: "numeric",
      render: (item) => (
        <Typography variant="body" weight="semibold" as="span" className="whitespace-nowrap tabular-nums">
          {formatMoney(item.amount)}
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
      return <EmptyState data-testid="report-returns-empty" icon="reset" title="reports.returnsList.empty" />;
    }
    const meta = list.data.meta;
    return (
      <Table
        data-testid="report-returned-item"
        columns={columns}
        rows={list.data.items}
        rowKey={returnedKey}
        isRefreshing={list.isFetching}
        {...(meta && {
          pagination: {
            "data-testid": "report-returns-pagination",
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
      data-testid="report-returns-modal"
      size="lg"
      title="reports.returnsList.title"
      description="reports.returnsList.description"
    >
      {open && renderBody()}
    </Modal>
  );
}
