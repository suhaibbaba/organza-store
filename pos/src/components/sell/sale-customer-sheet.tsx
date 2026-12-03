"use client";

import { useTranslations } from "next-intl";
import { UserRound } from "lucide-react";
import { BottomSheet } from "@/components/sell/bottom-sheet";
import { CustomerPicker, type PickedCustomer } from "@/components/sell/customer-picker";

interface SaleCustomerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (customer: PickedCustomer) => void;
}

// Links the sale to a customer, found by name or phone or added on the spot; the sale itself never needs one.
export function SaleCustomerSheet(props: SaleCustomerSheetProps) {
  // Mounted only while open, so it lands above the cart sheet and every search starts blank.
  return props.open ? <SaleCustomerForm {...props} /> : null;
}

function SaleCustomerForm({ open, onOpenChange, onPick }: SaleCustomerSheetProps) {
  const t = useTranslations("sell.saleCustomer");

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      name="sale-customer"
      className="max-h-[92dvh]"
      headerClassName="pb-0"
      title={
        <span className="flex items-center gap-2">
          <UserRound className="size-5 shrink-0 text-primary-700" aria-hidden="true" />
          {t("title")}
        </span>
      }
      description={t("subtitle")}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pb-5">
        <CustomerPicker
          value={null}
          onChange={(customer) => {
            if (customer) {
              onPick(customer);
              onOpenChange(false);
            }
          }}
          showRequired={false}
          name="sale"
        />
      </div>
    </BottomSheet>
  );
}
