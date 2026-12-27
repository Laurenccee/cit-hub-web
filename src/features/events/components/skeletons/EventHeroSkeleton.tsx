import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

/** Loading state for `EventHero` — mirrors the featured event hero layout
 *  without depending on event data. */
export default function EventHeroSkeleton() {
  return (
    <section className="grid grid-cols-1 gap-8 border-b-4 border-foreground pb-8 lg:max-h-[54rem] lg:grid-cols-12">
      <article className="lg:col-span-8 flex min-h-0 flex-col justify-between overflow-hidden border-b border-foreground pb-8 lg:max-h-[52rem] lg:border-b-0 lg:border-r-2 lg:pb-0 lg:pr-8">
        <div className="min-h-0 lg:flex-1 lg:overflow-hidden">
          <div className="flex items-center justify-between bg-foreground text-background px-3 py-1 mb-3 font-teletype text-xs uppercase tracking-widest font-bold">
            <div className="flex items-center gap-1.5 text-background">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-1/3" />
            </div>
            <Skeleton className="text-background/70 text-2xs" />
          </div>

          <Skeleton className="h-12 w-1/2 font-grotesque text-4xl sm:text-5xl md:text-6xl font-bold uppercase tracking-tight text-foreground leading-[0.92] mb-3" />

          <div className="flex flex-wrap items-baseline gap-3 mb-4 pb-2 border-b border-foreground text-xs font-teletype text-muted-foreground">
            <Skeleton className="h-5 w-1/3 bg-primary text-primary-foreground px-1.5 py-0.5 font-bold uppercase text-[10px]" />
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="ml-auto h-5 font-bold text-foreground" />
          </div>

          <div className="relative border-2 border-foreground bg-foreground p-1 mb-4 h-64 sm:h-80 lg:h-60 xl:h-80 w-full overflow-hidden filter grayscale contrast-125">
            <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
            <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
          </div>

          <p className="font-press-serif text-sm leading-relaxed text-foreground">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="mt-1 h-3 w-2/3" />
            <Skeleton className="mt-1 h-3 w-1/2" />
          </p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3 font-teletype text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Link href="#" className="bg-primary px-5 py-2.5 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors text-xs disabled">
                <Skeleton className="h-6 w-1/3" />
              </Link>
              <Skeleton className="h-9 w-9 border-2 border-foreground" />
            </div>
            <Skeleton className="text-label font-bold text-muted-foreground uppercase tracking-wider" />
          </div>
        </div>
      </article>

      <aside className="lg:col-span-4 lg:max-h-[52rem] flex flex-col gap-8 p-4 lg:p-6 lg:pt-0">
        <div className="border-2 border-foreground bg-card press-shadow flex flex-col h-full">
          <div className="p-4">
            <Skeleton className="h-4 w-1/3 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
            <Skeleton className="mt-0.5 h-4 w-1/2 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
          </div>
          <div className="flex-1 p-4 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-foreground/30 p-3 bg-secondary/20">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="mt-1 h-3 w-full font-teletype text-xs text-muted-foreground" />
              </div>
            ))}
          </div>
        </div>
      </aside>
    </section>
  );
}
