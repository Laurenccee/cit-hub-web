"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { DirectoryPaginationProps } from "../types";

/**
 * Press folio pagination for the registry table: sheet number on the left,
 * square prev / numbered / next controls on the right.
 */
export default function DirectoryPagination({
  showingFrom,
  showingTo,
  total,
  page,
  pageCount,
  onPageChange,
}: DirectoryPaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 font-teletype text-xs uppercase">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">Section folio:</span>
        <span className="font-bold text-foreground">
          Section S • Sheet {page} of {pageCount} ({showingFrom}–{showingTo} of{" "}
          {total.toLocaleString()})
        </span>
      </div>
      <Pagination page={page} pageCount={pageCount} onChange={onPageChange} />
    </div>
  );
}

function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const numbers = useMemo(() => {
    if (pageCount <= 7)
      return Array.from({ length: pageCount }, (_, i) => i + 1);
    const set = new Set<number>([
      1,
      2,
      page - 1,
      page,
      page + 1,
      pageCount - 1,
      pageCount,
    ]);
    return Array.from(set)
      .filter((n) => n >= 1 && n <= pageCount)
      .sort((a, b) => a - b);
  }, [page, pageCount]);

  const items: (number | "gap")[] = [];
  numbers.forEach((n, i) => {
    if (i > 0 && n - numbers[i - 1] > 1) items.push("gap");
    items.push(n);
  });

  return (
    <nav className="flex items-center gap-1.5" aria-label="Student registry sheets">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onChange(Math.max(1, page - 1))}
        className="border-2 border-foreground px-3 py-1 font-bold transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        ← Prev
      </button>
      {items.map((item, i) =>
        item === "gap" ? (
          <span
            key={`gap-${i}`}
            className="px-0.5 text-xs text-muted-foreground"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Sheet ${item}`}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            className={cn(
              "min-w-8 border-2 px-3 py-1 font-bold transition-colors",
              item === page
                ? "border-primary bg-primary text-primary-foreground"
                : "border-foreground hover:bg-foreground hover:text-background",
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page === pageCount}
        onClick={() => onChange(Math.min(pageCount, page + 1))}
        className="border-2 border-foreground px-3 py-1 font-bold transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next →
      </button>
    </nav>
  );
}
