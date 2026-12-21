"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getPageNumbers } from "@/utils/listing";

interface FolioPaginationProps {
  page: number;
  pageCount: number;
  /** Describes the folio for screen readers, e.g. "Pioneer ledger sheets". */
  ariaLabel: string;
  /** Client-driven paging (in-memory registers). */
  onPageChange?: (page: number) => void;
  /** URL-driven paging (server listings); renders real links. */
  getHref?: (page: number) => string;
}

interface SheetOptions {
  label?: string;
  className: string;
  disabled?: boolean;
  current?: boolean;
  children: ReactNode;
}

const sheetClass =
  "border-2 px-3 py-1 font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const idleClass =
  "border-foreground hover:bg-foreground hover:text-background";
const activeClass = "border-primary bg-primary text-primary-foreground";
const disabledClass = "cursor-not-allowed opacity-40";

/**
 * Folio-style paging: squared Prev / Next blocks around numbered sheets.
 * Shared by every register; pass `onPageChange` for in-memory lists or
 * `getHref` for URL-driven ones.
 */
export function FolioPagination({
  page,
  pageCount,
  ariaLabel,
  onPageChange,
  getHref,
}: FolioPaginationProps) {
  function renderSheet(
    target: number,
    { label, className, disabled = false, current = false, children }: SheetOptions,
  ) {
    const ariaCurrent = current ? ("page" as const) : undefined;

    if (getHref) {
      return disabled ? (
        <span aria-disabled="true" aria-label={label} className={className}>
          {children}
        </span>
      ) : (
        <Link
          href={getHref(target)}
          aria-label={label}
          aria-current={ariaCurrent}
          className={className}
        >
          {children}
        </Link>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-current={ariaCurrent}
        onClick={() => onPageChange?.(target)}
        className={className}
      >
        {children}
      </button>
    );
  }

  const atStart = page <= 1;
  const atEnd = page >= pageCount;

  return (
    <nav className="flex items-center gap-1.5" aria-label={ariaLabel}>
      {renderSheet(page - 1, {
        className: cn(sheetClass, idleClass, atStart && disabledClass),
        disabled: atStart,
        children: "← Prev",
      })}
      {getPageNumbers(page, pageCount).map((sheet, index) =>
        sheet === "gap" ? (
          <span
            key={`gap-${index}`}
            className="px-0.5 text-xs text-muted-foreground"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <span key={sheet} className="contents">
            {renderSheet(sheet, {
              label: `Sheet ${sheet}`,
              className: cn(
                sheetClass,
                "min-w-8 text-center",
                sheet === page ? activeClass : idleClass,
              ),
              current: sheet === page,
              children: sheet,
            })}
          </span>
        ),
      )}
      {renderSheet(page + 1, {
        className: cn(sheetClass, idleClass, atEnd && disabledClass),
        disabled: atEnd,
        children: "Next →",
      })}
    </nav>
  );
}

interface FolioFooterProps {
  /** Bold position readout, e.g. "Sheet 2 of 5". */
  status: ReactNode;
  /** Right-aligned tally, e.g. "42 dispatches in folio". */
  summary?: ReactNode;
  /** The `FolioPagination` nav. */
  children: ReactNode;
}

/** The ruled bar under a listing: position readout, paging, and tally. */
export function FolioFooter({ status, summary, children }: FolioFooterProps) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-b-2 border-t-4 border-foreground py-3 font-teletype text-xs uppercase">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Section folio:</span>
        <span className="font-bold text-foreground">{status}</span>
      </div>
      {children}
      {summary ? (
        <div className="text-xs font-bold text-muted-foreground">{summary}</div>
      ) : null}
    </div>
  );
}
