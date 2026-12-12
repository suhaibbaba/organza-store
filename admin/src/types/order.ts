import type { DISCOUNT_ENTRY_MODES } from "@/constants/orders";
import type { Customer } from "@/types/customer";
import type { ReactNode } from "react";
import type { TableSort } from "@store/ui";
import type { Control, FieldErrors, UseFormRegister, UseFormSetValue } from "react-hook-form";
import type { LucideIcon } from "lucide-react";
import type { I18n, Pagination } from "@store/shared/types/common";
import type { ListOrdersQuery } from "@store/shared/schemas/order";
import type { OrderFormSectionName } from "@/constants/orders";
import type { OrderCustomerFormValues } from "@/lib/validation/order-form";
import type {
  CollectionSummary,
  DiscountType,
  OrderChannel,
  OrderDiscountFilter,
  OrderStatus,
  OrderSummary,
  PaymentStatus,
} from "@store/shared/types/order";

// Mirrors ListOrdersQuery, but keeps "unset" distinct from the schema defaults and dates as yyyy-mm-dd.
export interface OrderListFilters {
  q: string;
  status: OrderStatus | null;
  channel: OrderChannel | null;
  paymentStatus: PaymentStatus | null;
  // A cancelled or returned order owes nothing and must not pad the outstanding amount.
  collectableOnly: boolean;
  // Quick sell's review list (spec.md "Quick sell"); false lists everything.
  hasQuickSale: boolean;
  // Only exchanges' new orders (spec.md "Exchanges"); false lists everything.
  isExchange: boolean;
  // Only orders with a discount of this kind; null lists everything.
  discount: OrderDiscountFilter | null;
  // With the courier (true) or not yet shipped (false); null lists both. Set by the collection cards.
  shipped: boolean | null;
  dateFrom: string;
  dateTo: string;
  sortBy: ListOrdersQuery["sortBy"];
  sortDir: ListOrdersQuery["sortDir"];
  page: number;
  pageSize: number;
}

export type DiscountEntryMode = (typeof DISCOUNT_ENTRY_MODES)[number];

// Both null = no discount; the two always move together (isDiscountConsistent).
export interface DiscountState {
  type: DiscountType | null;
  value: string | null;
}

// Display copies only: the API re-reads price and name, so a stale price can never become a wrong order.
// The credit part of a new counter sale, kept beside the form (spec.md "Customers and selling on credit").
export interface OrderCreditDraft {
  onCredit: boolean;
  customer: Customer | null;
  paidNow: string;
  // Draft line keys whose pieces stay in the shop until collected.
  keptKeys: string[];
}

export interface OrderDraftLine {
  // Adding the same item twice bumps this line rather than stacking a duplicate.
  key: string;
  productId: string;
  variantId: string | null;
  name: I18n;
  variantName: I18n | null;
  sku: string | null;
  imageUrl: string | null;
  unitPrice: string;
  // Guards against an order the backend will reject; the atomic stock guard is the real check.
  availableStock: number;
  quantity: number;
  discountType: DiscountType | null;
  discountValue: string | null;
  // Given away inside the order (order.createGift): priced at 0, never discounted.
  gift?: boolean;
}

export interface OrderDraftTotals {
  itemCount: number;
  // Item discounts already applied.
  subtotal: string;
  itemDiscountTotal: string;
  orderDiscountAmount: string;
  total: string;
}

// No Customer entity yet (spec.md "Customer information"): the snapshot is copied onto the order.
export interface OrderCustomerDraft {
  name: string;
  phone: string;
  whatsapp: string;
  address: string;
  // Read from the pasted Google Maps link; empty when there is none.
  latitude: string;
  longitude: string;
  note: string;
}

export interface CustomerFormProps {
  register: UseFormRegister<OrderCustomerFormValues>;
  control: Control<OrderCustomerFormValues>;
  setValue: UseFormSetValue<OrderCustomerFormValues>;
  errors: FieldErrors<OrderCustomerFormValues>;
}

export interface OrderKindFieldsProps {
  control: Control<OrderCustomerFormValues>;
  channel: string;
  isGift: boolean;
  canGift: boolean;
}

export interface OrderFormSectionProps {
  name: OrderFormSectionName;
  forceOpen?: boolean;
  children: ReactNode;
}

// Absent or 0 = that line is not part of this return.
export type ReturnQuantities = Record<string, number>;

// Who owes the difference of an exchange, from new total minus what came back.
export type ExchangeSide = "customer" | "shop" | "even";

export interface CustomerContactRowProps {
  icon?: LucideIcon;
  // Multi-line content (an address) aligns to the top instead of the middle.
  multiline?: boolean;
  className?: string;
  children: ReactNode;
}

export interface CollectionTableProps {
  orders: OrderSummary[];
  meta: Pagination | null;
  isRefreshing: boolean;
  selectedIds: string[];
  sort: TableSort;
  onToggle: (id: string) => void;
  onToggleAll: (select: boolean) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export interface OrderFiltersValue {
  status: OrderListFilters["status"];
  channel: OrderListFilters["channel"];
  paymentStatus: OrderListFilters["paymentStatus"];
  hasQuickSale: boolean;
  isExchange: boolean;
  discount: OrderListFilters["discount"];
  shipped: OrderListFilters["shipped"];
  dateFrom: string;
  dateTo: string;
}

export interface OrderSortValue {
  sortBy: OrderListFilters["sortBy"];
  sortDir: OrderListFilters["sortDir"];
}

export type OrderFilterKey = "paymentStatus";

export interface OrderFiltersProps {
  value: OrderFiltersValue;
  sort: OrderSortValue;
  onApply: (value: OrderFiltersValue, sort: OrderSortValue) => void;
  // A page that fixes a filter (collection: unpaid only) hides it.
  omit?: readonly OrderFilterKey[];
}

export interface OrderFilterChipsProps {
  value: OrderFiltersValue;
  onChange: (value: OrderFiltersValue) => void;
}

export interface CollectionActionBarProps {
  count: number;
  amount: string;
  isPending: boolean;
  onConfirm: () => void;
  onClear: () => void;
}

// Which of the collection cards' groups the list is narrowed to.
export type CollectionCardFilter = "all" | "withCourier" | "notShipped" | "overdue";

export interface CollectionSummaryCardsProps {
  summary: CollectionSummary;
  active: CollectionCardFilter;
  onSelect: (filter: CollectionCardFilter) => void;
}
