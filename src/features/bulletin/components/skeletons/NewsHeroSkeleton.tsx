import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

/** Loading state for `NewsHero` — mirrors the featured article hero layout
 *  without depending on news data. */
export default function NewsHeroSkeleton() {
  return (
    <article className="flex flex-col w-full border-4 border-foreground bg-card press-shadow-heavy">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-foreground text-background px-4 py-2 font-teletype text-xs uppercase tracking-widest font-bold">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <Skeleton className="text-background/70 text-2xs hidden sm:inline" />
      </div>

      <div className="p-6 sm:p-8 lg:p-10 gap-6 flex flex-col">
        <Skeleton className="h-10 w-2/3 font-grotesque font-bold uppercase tracking-tight text-foreground hover:text-primary transition-colors" />

        <div className="flex flex-wrap items-baseline gap-3 border-b-2 border-foreground pb-3 font-teletype text-xs text-muted-foreground">
          <Skeleton className="h-6 w-24 bg-primary px-2 py-0.5 text-2xs font-bold uppercase text-primary-foreground" />
          <Skeleton className="h-5 w-1/2 text-label" />
          <Skeleton className="ml-auto h-5 text-label font-bold text-foreground" />
        </div>

        <div className="relative border-2 border-foreground bg-foreground p-1 h-64 sm:h-96 w-full overflow-hidden filter grayscale contrast-125">
          <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
          <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-40 pointer-events-none" />
          <div className="flex flex-wrap items-center justify-between gap-1 border-t-2 border-foreground bg-secondary p-2 font-teletype text-label">
            <Skeleton className="h-4 w-1/2 font-press-serif text-xs italic text-foreground" />
            <Skeleton className="h-4 w-1/4 text-2xs font-bold uppercase text-primary" />
          </div>
        </div>

        <p className="font-press-serif text-[15px] leading-relaxed text-foreground">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="mt-1 h-4 w-2/3" />
          <Skeleton className="mt-1 h-3 w-1/3" />
        </p>

        <div className="border-l-4 border-primary bg-accent py-2 pl-3 font-teletype text-xs tracking-wide text-foreground">
          <Skeleton className="h-4 w-full" />
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3 font-teletype text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="#" className="bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/90 disabled">
              <Skeleton className="h-6 w-20" />
            </Link>
            <Skeleton className="h-9 w-9 border-2 border-foreground" />
          </div>
          <Skeleton className="text-2xs font-bold uppercase tracking-wider text-muted-foreground" />
        </div>
      </div>
    </article>
  );
}
