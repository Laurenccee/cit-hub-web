import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Loading state for `HomeNewsSection` — mirrors the news section layout
 *  (featured hero + compact grid) without depending on news data. */
export default function HomeNewsSectionSkeleton() {
  return (
    <section className="lg:col-span-2 flex flex-col gap-6">
      <div className="border-b-4 border-foreground pb-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <Skeleton className="h-5 w-24 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
            <Skeleton className="mt-0.5 h-10 w-1/3 font-grotesque text-3xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-foreground" />
          </div>
          <Link
            href="/bulletin"
            className="shrink-0 border-2 border-foreground px-3 py-1 font-teletype text-[10px] font-bold uppercase tracking-widest"
          >
            <Skeleton className="h-4 w-20" />
          </Link>
        </div>
      </div>

      {/* Featured hero placeholder */}
      <div className="border-4 border-foreground bg-card press-shadow-heavy">
        <div className="border-2 border-foreground p-4">
          <Skeleton className="h-4 w-20 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
          <Skeleton className="mt-1 h-4 w-1/2 font-grotesque text-xl font-bold uppercase tracking-tight text-foreground" />
          <Skeleton className="mt-1.5 h-3 w-1/3 font-press-serif text-sm italic text-muted-foreground" />
          <Skeleton className="mt-2 h-3 w-full font-teletype text-2xs text-muted-foreground uppercase tracking-widest" />
        </div>
      </div>

      {/* Compact news grid placeholder */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="border-2 border-foreground bg-card press-shadow flex flex-col">
            <div className="relative h-44 border-b-2 border-foreground bg-foreground overflow-hidden">
              <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
              <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
            </div>
            <div className="p-4 flex flex-col flex-1 gap-3">
              <Skeleton className="h-3 w-1/3 font-teletype text-2xs font-bold text-primary uppercase tracking-widest" />
              <Skeleton className="mt-1 h-4 w-3/4 font-grotesque font-bold text-xl uppercase tracking-tight text-foreground leading-tight" />
              <Skeleton className="mt-1 h-3 w-full font-teletype text-2xs text-muted-foreground uppercase mb-2" />
              <Skeleton className="h-6 w-2/3 font-press-serif text-sm leading-relaxed text-foreground line-clamp-3" />
              <div className="mt-auto border-t border-b border-foreground py-2 text-xs font-teletype space-y-1 bg-secondary/40 px-2 -mx-4">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="mt-1 h-3 w-1/4" />
              </div>
            </div>
            <div className="p-4 pt-3 flex items-center gap-2">
              <Button variant="outline" size="lg" disabled className="flex-1">
                <Skeleton className="h-4 w-1/3" />
              </Button>
              <Skeleton className="h-9 w-9 border-2 border-foreground" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
