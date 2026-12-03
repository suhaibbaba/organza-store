"use client";

import { useTranslations } from "next-intl";
import { Repeat, ScanBarcode, Zap } from "lucide-react";
import { Button } from "@store/ui";

interface TopBarActionsProps {
  onScan: () => void;
  // Absent for an account without product.quickSell: the button is not drawn.
  onQuickSell?: () => void;
  // Absent without order.exchange.
  onExchange?: () => void;
  // Lit while the cart holds an exchange's new pieces.
  isExchanging?: boolean;
}

// On a tablet the scan button is an icon only; on a phone the three share the row under the search, named.
export function TopBarActions({ onScan, onQuickSell, onExchange, isExchanging = false }: TopBarActionsProps) {
  const t = useTranslations("sell");

  return (
    <>
      <Button
        variant="secondary"
        onClick={onScan}
        aria-label={t("screen.scan")}
        data-test-selector="pos-scan-open"
        icon={<ScanBarcode className="size-4 shrink-0" aria-hidden="true" />}
        title={t("screen.scan")}
        className="max-tab:flex-1 tab:w-11 tab:shrink-0 tab:px-0"
      >
        <span className="tab:hidden">{t("screen.scanShort")}</span>
      </Button>

      {onQuickSell && (
        <Button
          variant="secondary"
          onClick={onQuickSell}
          data-test-selector="pos-quick-sell-open"
          icon={<Zap className="size-4 shrink-0 text-warning-700" aria-hidden="true" />}
          className="px-3 max-tab:flex-1 tab:shrink-0"
        >
          {t("quickSell.open")}
        </Button>
      )}

      {onExchange && (
        <Button
          variant={isExchanging ? "primary" : "secondary"}
          onClick={onExchange}
          aria-label={t("exchange.open")}
          data-testid="pos-exchange-open"
          icon={<Repeat className="size-4 shrink-0" aria-hidden="true" />}
          className="px-3 max-tab:flex-1 tab:shrink-0"
        >
          {t("exchange.open")}
        </Button>
      )}
    </>
  );
}
