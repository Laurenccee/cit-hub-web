import type { ReactNode } from "react";

interface DispatchChip {
  label: string;
  /** Renders the chip in the highlighted block instead of plain text. */
  strong?: boolean;
}

interface DeskDispatchTickerProps {
  /** The crimson stamp on the left of the wire. */
  label?: string;
  headline: ReactNode;
  transmission?: string;
  chips?: DispatchChip[];
  className?: string;
}

/**
 * The dark dispatch wire that sits under the nav on every desk page. Shared by
 * the faculty, pioneers, and student registers so the wire copy stays in one
 * place instead of being retyped per page.
 */
export function DeskDispatchTicker({
  label = "CIT Senate Dispatch",
  headline,
  transmission,
  chips = [],
  className = "",
}: DeskDispatchTickerProps) {
  return (
    <div
      className={`border-b-2 border-foreground bg-foreground px-4 py-2 font-teletype text-[11px] uppercase tracking-widest text-background sm:px-8 ${className}`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 bg-primary px-2 py-0.5 text-[10px] font-bold tracking-normal text-primary-foreground">
            {label}
          </span>
          <span className="min-w-0 font-semibold tracking-spaced">{headline}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[10px] text-background/70">
          {transmission ? <span>Transmission: {transmission}</span> : null}
          {chips.map((chip) => (
            <span key={chip.label} className="flex items-center gap-4">
              <span aria-hidden="true">•</span>
              {chip.strong ? (
                <span className="bg-background/10 px-1.5 py-0.5 font-bold text-background">
                  {chip.label}
                </span>
              ) : (
                <span>{chip.label}</span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
