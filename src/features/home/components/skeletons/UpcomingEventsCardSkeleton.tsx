import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Loading state for `UpcomingEventsCard` — mirrors the upcoming events card
 *  without depending on event data. */
export default function UpcomingEventsCardSkeleton() {

  return (
    <div className="border-2 border-foreground bg-card p-3 press-shadow">
      <div className="flex items-end justify-between gap-3 border-b-4 border-foreground pb-3">
        <div>
          <Skeleton className="h-5 w-20 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
          <Skeleton className="mt-0.5 h-8 w-1/3 font-grotesque text-3xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-foreground" />
        </div>
        <Skeleton className="shrink-0 h-8 border border-foreground px-2 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-wider text-foreground" />
      </div>
      <div className="flex-1 p-3">
        <ul className="divide-y divide-dashed divide-border">
          {[1, 2, 3].map((i) => (
            <li key={i} className="group flex items-start gap-3 py-2 first:pt-0 last:pb-0">
              <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center border-2 border-foreground bg-secondary">
                <Skeleton className="h-4 w-8" />
                <Skeleton className="h-6 w-8" />
              </span>
              <span className="min-w-0 flex-1">
                <Skeleton className="h-4 w-2/3 font-grotesque text-sm font-bold uppercase tracking-tight text-foreground" />
                <Skeleton className="mt-0.5 h-3 w-1/2 font-press-serif text-xs italic text-muted-foreground" />
                <Skeleton className="mt-0.5 h-3 w-1/3 font-teletype text-[9px] uppercase tracking-wider text-muted-foreground" />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t-2 border-foreground p-3">
        <Button asChild variant="outline" disabled className="w-full">
          <Link href="/events">
            <Skeleton className="h-4 w-1/3" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
