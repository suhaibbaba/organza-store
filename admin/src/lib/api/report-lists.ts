import { apiFetch } from "@/lib/api/client";
import { timezoneOffsetMinutes } from "@/lib/report-range";
import type { GiftItem, ReportExpense, ReportListPage, ReturnedItem } from "@/types/report";

function listParams(from: string, to: string, page: number, pageSize: number): string {
  return new URLSearchParams({
    from,
    to,
    tzOffset: String(timezoneOffsetMinutes()),
    page: String(page),
    pageSize: String(pageSize),
  }).toString();
}

// The pieces given away in the range, behind the profit statement's gifts line.
export async function fetchGiftItems(
  from: string,
  to: string,
  page: number,
  pageSize: number,
): Promise<ReportListPage<GiftItem>> {
  const { data, meta } = await apiFetch<GiftItem[]>(`/api/reports/gift-items?${listParams(from, to, page, pageSize)}`);
  return { items: data, meta };
}

// The sale lines with pieces back from them, behind the returns card.
export async function fetchReturnedItems(
  from: string,
  to: string,
  page: number,
  pageSize: number,
): Promise<ReportListPage<ReturnedItem>> {
  const { data, meta } = await apiFetch<ReturnedItem[]>(
    `/api/reports/returned-items?${listParams(from, to, page, pageSize)}`,
  );
  return { items: data, meta };
}

// The approved expenses the statement subtracts, behind its expenses line.
export async function fetchReportExpenses(
  from: string,
  to: string,
  page: number,
  pageSize: number,
): Promise<ReportListPage<ReportExpense>> {
  const { data, meta } = await apiFetch<ReportExpense[]>(
    `/api/reports/expenses?${listParams(from, to, page, pageSize)}`,
  );
  return { items: data, meta };
}
