"use client";

import { cn } from "@/lib/utils";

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
        "border-l border-foreground px-3 py-1 font-teletype text-xs uppercase transition-colors first:border-l-0",
        active
          ? "bg-foreground font-bold text-background"
          : "text-muted-foreground hover:bg-primary hover:text-primary-foreground",
      )}
    >
      {label} ({count.toLocaleString()})
    </button>
  );
}
