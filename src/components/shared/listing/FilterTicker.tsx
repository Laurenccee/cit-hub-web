"use client";

import { cn } from "@/lib/utils";

interface FilterTickerLinkProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

/**
 * One link in a ticker row (year levels, ranks). Shared by the registries so
 * the ticker rows stay identical across desks.
 */
export function FilterTickerLink({
  label,
  count,
  active,
  onClick,
}: FilterTickerLinkProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "font-teletype text-xs uppercase tracking-wider outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active
          ? "bg-foreground px-2 py-0.5 font-bold text-background"
          : "text-muted-foreground hover:text-primary",
      )}
    >
      {label} ({count.toLocaleString()})
    </button>
  );
}
