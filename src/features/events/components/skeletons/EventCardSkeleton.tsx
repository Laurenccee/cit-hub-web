import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Loading state for `EventCard` — mirrors the event card layout
 *  without depending on event data. */
export default function EventCardSkeleton() {
  return (
    <article className="border-2 border-foreground bg-card flex flex-col justify-between press-shadow h-full">
      <div className="bg-foreground text-background px-3 py-1.5 flex items-center justify-between font-teletype text-[11px] border-b-2 border-foreground">
        <Skeleton className="font-bold tracking-widest text-primary bg-card px-1.5 py-0.5 text-2xs" />
        <Skeleton className="tracking-widest text-background/80 text-2xs uppercase" />
      </div>

      <div className="relative h-44 border-b-2 border-foreground bg-foreground overflow-hidden">
        <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
        <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
      </div>

      <div className="flex flex-col flex-1 p-4 gap-3">
        <Skeleton className="h-3 w-1/4 font-teletype text-2xs font-bold text-primary uppercase tracking-widest" />
        <Skeleton className="mt-1 h-4 w-2/3 font-grotesque font-bold text-2xl uppercase tracking-tight text-foreground leading-tight mb-2" />
        <Skeleton className="mt-1 h-3 w-full font-teletype text-2xs text-muted-foreground uppercase mb-2" />
        <Skeleton className="h-6 w-2/3 font-press-serif text-sm leading-relaxed text-foreground line-clamp-3 mb-3" />
        <div className="border-t border-b border-foreground py-2 text-xs font-teletype space-y-1 bg-secondary/50 px-2 -mx-4">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="mt-1 h-3 w-1/3" />
        </div>
      </div>

      <div className="p-4 pt-0 flex items-center gap-2">
        <Button asChild variant="default" size="lg" disabled className="flex-1">
          <Link href="#">
            <Skeleton className="h-4 w-1/2" />
          </Link>
        </Button>
        <Skeleton className="h-9 w-9 border-2 border-foreground" />
      </div>
    </article>
  );
}
