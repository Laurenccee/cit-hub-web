"use client";

import { FolioPagination } from "@/components/shared/listing/FolioPagination";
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
      <FolioPagination
        page={page}
        pageCount={pageCount}
        onPageChange={onPageChange}
        ariaLabel="Student registry sheets"
      />
    </div>
  );
}
