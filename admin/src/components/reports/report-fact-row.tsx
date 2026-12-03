import { ChevronLeft, ChevronRight } from "lucide-react";
import { Typography } from "@store/ui";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ReportFactRowProps } from "@/types/report";

export function ReportFactRow({ label, value, hint, name, href }: ReportFactRowProps) {
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col">
        <Typography variant="body" tone="muted" as="dt">
          {label}
        </Typography>
        {hint && (
          <Typography variant="caption" tone="muted" as="span">
            {hint}
          </Typography>
        )}
      </div>
      <Typography variant="body" weight="semibold" as="dd" className="shrink-0 tabular-nums">
        {value}
      </Typography>
      {href && (
        <>
          <ChevronLeft className="hidden size-4 shrink-0 self-center text-ink-muted rtl:block" aria-hidden="true" />
          <ChevronRight className="size-4 shrink-0 self-center text-ink-muted rtl:hidden" aria-hidden="true" />
        </>
      )}
    </>
  );
  const className = "flex items-baseline gap-3 py-2.5";

  // A figure with a list behind it opens that list; the whole row is the target.
  if (href) {
    return (
      <Link
        href={href}
        className={cn(className, "-mx-3 min-h-11 rounded-control px-3 transition-colors hover:bg-sunken focus-darken")}
        data-test-selector={`report-fact-${name}`}
      >
        {body}
      </Link>
    );
  }
  return (
    <div className={className} data-test-selector={`report-fact-${name}`}>
      {body}
    </div>
  );
}
