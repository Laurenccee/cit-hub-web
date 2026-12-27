import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `PioneerCard` — mirrors the pioneer register card layout
 *  without depending on pioneer data. */
export default function PioneerCardSkeleton() {
  return (
    <div className="Card flex flex-col justify-between gap-0 py-0 press-shadow border-2 border-foreground bg-card">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
          <Skeleton className="shrink-0 bg-primary px-1.5 py-0.5 font-bold text-primary-foreground" />
          <Skeleton className="min-w-0 break-words text-background/80" />
        </div>

        <div className="relative h-44 overflow-hidden border-b-2 border-foreground bg-foreground grayscale contrast-125">
          <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
          <div className="press-halftone pointer-events-none absolute inset-0 opacity-40" />
        </div>

        <div className="p-4">
          <Skeleton className="mb-1 break-words font-teletype text-[10px] font-bold uppercase tracking-widest text-primary" />
          <Skeleton className="mt-1 h-8 w-3/4 break-words font-grotesque text-2xl font-bold uppercase leading-tight tracking-tight text-foreground" />
          <Skeleton className="mt-2 break-words font-teletype text-[10px] uppercase tracking-wide text-muted-foreground" />

          <div className="mt-4 space-y-1 border-y border-foreground bg-background px-2 py-2 font-teletype text-xs">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="mt-1 h-3 w-1/2" />
            <Skeleton className="mt-1 h-3 w-1/3" />
            <Skeleton className="mt-1 h-3 w-1/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
