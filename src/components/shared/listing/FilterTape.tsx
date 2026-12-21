"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Bordered strip that holds a row of `FilterTapeChip`s. */
export function FilterTape({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 flex flex-wrap items-stretch border-2 border-foreground bg-card font-teletype text-xs uppercase">
      {children}
    </div>
  );
}

interface FilterTapeChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

/**
 * One segment of a bordered filter tape (majors, designations, year levels).
 * Shared by the registries so the tape reads the same on every desk.
 */
export function FilterTapeChip({
  label,
  count,
  active,
  onClick,
}: FilterTapeChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "border-l border-foreground px-3 py-1 font-teletype text-xs uppercase outline-none transition-colors first:border-l-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
        active
          ? "bg-foreground font-bold text-background"
          : "text-muted-foreground hover:bg-primary hover:text-primary-foreground",
      )}
    >
      {label} ({count.toLocaleString()})
    </button>
  );
}
