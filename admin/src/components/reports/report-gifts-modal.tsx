"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { EmptyState, Modal, Skeleton, Table, Typography, type Column } from "@store/ui";
import { DEFAULT_PAGE } from "@store/shared/constants/pagination";
import { ProductImage } from "@/components/products/product-image";
import { ReportError } from "@/components/reports/report-states";
import { useGiftItemsQuery } from "@/hooks/use-report-lists";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { localize } from "@/lib/i18n-content";
import { REPORT_LIST_PAGE_SIZE, REPORT_THUMB_SIZES } from "@/constants/reports";
import type { GiftItem, ReportListModalProps } from "@/types/report";

function giftKey(item: GiftItem): string {
  return `${item.productId ?? "none"}-${item.variantId ?? "none"}`;
}

// What the gifts line adds up: each piece given away in the period, at the price it would have sold for.
export function ReportGiftsModal({ open, onOpenChange, range }: ReportListModalProps) {
  const locale = useLocale();
  const formatMoney = useMoneyFormatter();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const list = useGiftItemsQuery(range.from, range.to, page, REPORT_LIST_PAGE_SIZE, open);

  const columns: Column<GiftItem>[] = [
    {
      key: "product",
      header: "reports.giftsList.product",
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
      key: "quantity",
      header: "reports.giftsList.quantity",
      align: "numeric",
      render: (item) => <span className="tabular-nums">{item.quantity}</span>,
    },
    {
      key: "price",
      header: "reports.giftsList.price",
      align: "numeric",
      render: (item) => <span className="whitespace-nowrap tabular-nums">{formatMoney(item.unitPrice)}</span>,
    },
    {
      key: "value",
      header: "reports.giftsList.value",
      align: "numeric",
      render: (item) => (
        <Typography variant="body" weight="semibold" as="span" className="whitespace-nowrap tabular-nums">
          {formatMoney(item.value)}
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
      return <EmptyState data-testid="report-gifts-empty" icon="gift" title="reports.giftsList.empty" />;
    }
    const meta = list.data.meta;
    return (
      <Table
        data-testid="report-gift-item"
        columns={columns}
        rows={list.data.items}
        rowKey={giftKey}
        isRefreshing={list.isFetching}
        {...(meta && {
          pagination: {
            "data-testid": "report-gifts-pagination",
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
      data-testid="report-gifts-modal"
      size="lg"
      title="reports.giftsList.title"
      description="reports.giftsList.description"
    >
      {open && renderBody()}
    </Modal>
  );
}
