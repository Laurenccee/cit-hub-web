import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

/** Loading state for `NewsCard` — mirrors the bulletin news card layout
 *  without depending on news data. */
export default function NewsCardSkeleton() {
  return (
    <article className="border-2 border-foreground bg-card flex flex-col justify-between press-shadow">
      <div className="bg-foreground text-background px-3 py-1.5 flex items-center justify-between font-teletype text-[11px] border-b-2 border-foreground">
        <Skeleton className="font-bold tracking-widest text-primary bg-card px-1.5 py-0.5 text-2xs" />
        <Skeleton className="tracking-widest text-background/80 text-2xs uppercase" />
      </div>

      <div className="relative h-44 border-b-2 border-foreground bg-foreground overflow-hidden">
        <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
        <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
      </div>

      <div className="flex flex-col flex-1 p-4 gap-3">
        <Skeleton className="h-3 w-1/3 font-teletype text-2xs font-bold text-primary uppercase tracking-widest" />
        <Skeleton className="mt-1 h-4 w-3/4 font-grotesque font-bold text-xl uppercase tracking-tight text-foreground leading-tight mb-2" />
        <Skeleton className="h-6 w-2/3 font-press-serif text-sm leading-relaxed text-foreground line-clamp-3 flex-1" />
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
    </article>
  );
}
