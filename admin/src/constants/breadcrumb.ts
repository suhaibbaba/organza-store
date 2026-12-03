import type { BreadcrumbLeafKind } from "@/types/layout";

// Path segments that name an action rather than a record id.
export const BREADCRUMB_ACTION_SEGMENTS: Readonly<Record<string, BreadcrumbLeafKind>> = {
  new: "new",
  edit: "edit",
  exchange: "exchange",
};

// Never a "back" target: a form (saved, it has nothing left to show; unsaved, it reopens empty) or a sign-in page.
export const BACK_SKIP_SEGMENTS: readonly string[] = ["new", "edit", "exchange", "login", "set-password", "offline"];

// Sections whose leaves have their own wording ("Order details"); the rest use the generic one.
export const BREADCRUMB_SECTIONS: Readonly<Record<string, readonly BreadcrumbLeafKind[]>> = {
  orders: ["detail", "new", "exchange"],
  products: ["detail", "new", "edit"],
  customers: ["detail"],
  suppliers: ["detail"],
};
