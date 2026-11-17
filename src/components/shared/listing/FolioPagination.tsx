"use client";

import { cn } from "@/lib/utils";

interface FolioPaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Describes the folio for screen readers, e.g. "Pioneer ledger sheets". */
  ariaLabel: string;
}

/**
 * Folio-style paging: squared Prev / Next blocks around numbered sheets.
 * Shared by the pioneer and faculty registers.
 */
export function FolioPagination({
  page,
  pageCount,
  onPageChange,
  ariaLabel,
}: FolioPaginationProps) {
  const stepClass =
    "border-2 border-foreground px-3 py-1 font-bold transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav className="flex items-center gap-1.5" aria-label={ariaLabel}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={stepClass}
      >
        ← Prev
      </button>
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((sheet) => (
        <button
          key={sheet}
          type="button"
          aria-label={`Sheet ${sheet}`}
          aria-current={sheet === page ? "page" : undefined}
          onClick={() => onPageChange(sheet)}
          className={cn(
            "min-w-8 border-2 px-3 py-1 font-bold transition-colors",
            sheet === page
              ? "border-primary bg-primary text-primary-foreground"
              : "border-foreground hover:bg-foreground hover:text-background",
          )}
        >
          {sheet}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        className={stepClass}
      >
        Next →
      </button>
    </nav>
  );
}
