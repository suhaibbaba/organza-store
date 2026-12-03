import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  REPORT_EXPENSES_QUERY_KEY,
  REPORT_GIFT_ITEMS_QUERY_KEY,
  REPORT_RETURNED_ITEMS_QUERY_KEY,
  REPORTS_STALE_TIME_MS,
} from "@/constants/reports";
import { fetchGiftItems, fetchReportExpenses, fetchReturnedItems } from "@/lib/api/report-lists";

// Fetched only while its modal is open: nobody pays for a list they did not ask to see.
export function useGiftItemsQuery(from: string, to: string, page: number, pageSize: number, enabled: boolean) {
  return useQuery({
    queryKey: [REPORT_GIFT_ITEMS_QUERY_KEY, from, to, page, pageSize],
    queryFn: () => fetchGiftItems(from, to, page, pageSize),
    enabled: enabled && Boolean(from && to),
    staleTime: REPORTS_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useReturnedItemsQuery(from: string, to: string, page: number, pageSize: number, enabled: boolean) {
  return useQuery({
    queryKey: [REPORT_RETURNED_ITEMS_QUERY_KEY, from, to, page, pageSize],
    queryFn: () => fetchReturnedItems(from, to, page, pageSize),
    enabled: enabled && Boolean(from && to),
    staleTime: REPORTS_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}

export function useReportExpensesQuery(from: string, to: string, page: number, pageSize: number, enabled: boolean) {
  return useQuery({
    queryKey: [REPORT_EXPENSES_QUERY_KEY, from, to, page, pageSize],
    queryFn: () => fetchReportExpenses(from, to, page, pageSize),
    enabled: enabled && Boolean(from && to),
    staleTime: REPORTS_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  });
}
