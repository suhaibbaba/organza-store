"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, FormField, SegmentedControl, Typography } from "@store/ui";
import { fieldTestSelector } from "@store/shared/lib/testSelector";
import type { DiscountType } from "@store/shared/types/order";
import { fromCents, isDiscountValueInRange, maxDiscountValue, toCents } from "@/lib/money";
import { DISCOUNT_ENTRY_MODES } from "@/constants/pos";
import { isNonNegativeIntegerString } from "@/lib/validation/numeric";
import { useCurrencySymbol } from "@/hooks/use-currency-symbol";
import { useMoneyFormatter } from "@/hooks/use-money-formatter";
import { NumericInput } from "@/components/fields/numeric-input";
import { BottomSheet } from "@/components/sell/bottom-sheet";
import type { DiscountEntryMode, DiscountState } from "@/types/cart";

interface DiscountSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The line's own name, or the whole sale.
  title: string;
  // What a percentage is a percentage of, and what a flat sum is held to.
  baseAmount: string;
  current: DiscountState;
  onApply: (type: DiscountType | null, value: string | null) => void;
}

// Only the (type, value) pair is captured; the server works out the money (spec.md "Discounts").
export function DiscountSheet({ open, onOpenChange, title, baseAmount, current, onApply }: DiscountSheetProps) {
  const t = useTranslations("sell.discount");
  const formatMoney = useMoneyFormatter();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      name="discount"
      compact
      title={t("title")}
      description={t("subtitle", { name: title, amount: formatMoney(baseAmount) })}
    >
      {/* Its own component so reopening shows what is applied, not what was last typed and abandoned. */}
      <DiscountForm
        baseAmount={baseAmount}
        current={current}
        onApply={(type, value) => {
          onApply(type, value);
          onOpenChange(false);
        }}
      />
    </BottomSheet>
  );
}

interface DiscountFormProps {
  baseAmount: string;
  current: DiscountState;
  onApply: (type: DiscountType | null, value: string | null) => void;
}

function DiscountForm({ baseAmount, current, onApply }: DiscountFormProps) {
  const t = useTranslations("sell.discount");
  const currency = useCurrencySymbol();
  const formatMoney = useMoneyFormatter();
  const [mode, setMode] = useState<DiscountEntryMode>(current.type ?? "PERCENT");
  const [value, setValue] = useState(current.value ?? "");

  const trimmed = value.trim();
  // The price the customer pays becomes a sum off: 250 paid as 120 is 130 off, stored as a fixed discount.
  const type: DiscountType = mode === "PERCENT" ? "PERCENT" : "AMOUNT";
  const isWhole = trimmed !== "" && isNonNegativeIntegerString(trimmed);
  const priceOff = mode === "PRICE" && isWhole ? toCents(baseAmount) - toCents(trimmed) : null;
  const sent = priceOff === null ? trimmed : String(Number(fromCents(priceOff)));
  // Whole numbers only on both sides: a stray "." on a counter keypad is a mis-key.
  const isValid = isWhole && (priceOff === null || priceOff > 0) && isDiscountValueInRange(type, sent, baseAmount);
  const showRangeError = trimmed !== "" && !isValid;
  const max = mode === "PRICE" ? Math.max(0, Math.ceil(Number(baseAmount)) - 1) : maxDiscountValue(type, baseAmount);
  const changeMode = (next: DiscountEntryMode) => {
    setMode(next);
    setValue("");
  };

  return (
    <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-5">
      <div className="flex flex-col gap-2">
        <Typography as="span" variant="label">
          {t("typeLabel")}
        </Typography>
        <SegmentedControl
          data-testid="pos-segmented"
          label={t("typeLabel")}
          value={mode}
          onChange={changeMode}
          options={DISCOUNT_ENTRY_MODES.map((option) => ({
            value: option,
            label: option === "AMOUNT" && currency ? t("type.AMOUNT_currency", { currency }) : t(`type.${option}`),
          }))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <FormField
          label={
            mode !== "PERCENT" && currency
              ? `sell.discount.valueLabel.${mode}_currency`
              : `sell.discount.valueLabel.${mode}`
          }
          labelValues={{ currency }}
          htmlFor="pos-discount-value"
          required
        >
          {/* No autoFocus: the phone keyboard would cover the type buttons and Apply. */}
          <NumericInput
            id="pos-discount-value"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={String(Math.max(max, 1)).length}
            placeholder={t(`valuePlaceholder.${mode}`)}
            aria-invalid={showRangeError}
            enterKeyHint="done"
            data-testid={fieldTestSelector("pos-discount-value")}
            className=" sm:max-w-40"
          />
        </FormField>
        {mode === "PRICE" && isValid && priceOff !== null && (
          <Typography variant="body" weight="semibold" as="p" data-test-selector="pos-discount-price-off">
            {t("priceOff", { amount: formatMoney(fromCents(priceOff)) })}
          </Typography>
        )}
        {showRangeError && (
          <Alert tone="danger" data-testid="alert-destructive">
            {mode === "PERCENT"
              ? t("invalid.PERCENT", { max })
              : mode === "PRICE"
                ? t("invalid.PRICE", { max: formatMoney(baseAmount) })
                : t("invalid.AMOUNT", { max: formatMoney(baseAmount) })}
          </Alert>
        )}
      </div>

      {/* Remove is danger (undoing a promised discount is not neutral); Apply ends the row in both directions. */}
      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {current.type && (
          <Button
            type="button"
            variant="danger"
            onClick={() => onApply(null, null)}
            data-testid="pos-discount-remove"
            className={"w-full sm:w-auto"}
          >
            {t("remove")}
          </Button>
        )}
        <Button
          type="button"
          onClick={() => isValid && onApply(type, sent)}
          data-testid="pos-discount-apply"
          disabled={!isValid}
          className={"w-full sm:w-auto"}
        >
          {t("apply")}
        </Button>
      </div>
    </div>
  );
}
