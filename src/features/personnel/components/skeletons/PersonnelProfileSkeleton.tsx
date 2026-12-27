import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Loading state for `PersonnelProfile` — mirrors the personnel detail page
 *  layout (hero, contact card, education card, teaching load, sidebar)
 *  without depending on personnel data. */
export default function PersonnelProfileSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        <Link
          href="/personnel"
          className="inline-flex items-center gap-1.5 border-2 border-foreground bg-card px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
        >
          <ChevronLeft className="h-3 w-3" />
          <Skeleton className="h-4 w-1/3" />
        </Link>

        {/* Personnel hero */}
        <div className="border-2 border-foreground bg-card press-shadow p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="relative h-20 w-20 shrink-0 border-2 border-foreground bg-foreground overflow-hidden">
              <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Skeleton className="h-10 w-10 text-background/30" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <Skeleton className="h-5 w-1/3 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
              <Skeleton className="mt-1 h-6 w-1/2 font-grotesque text-xl font-bold uppercase leading-tight tracking-tight text-foreground" />
              <Skeleton className="mt-1.5 h-3 w-1/3 text-muted-foreground" />
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-sidebar">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="border-2 border-foreground bg-card press-shadow p-4 sm:p-6">
              <Skeleton className="h-5 w-1/3 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
              <Skeleton className="mt-1 h-4 w-1/2 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
              <div className="mt-3 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex justify-between gap-3">
                    <Skeleton className="shrink-0 text-muted-foreground h-3 w-16" />
                    <Skeleton className="break-words text-right font-bold text-foreground h-3 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
            <div className="border-2 border-foreground bg-card press-shadow p-4 sm:p-6">
              <Skeleton className="h-5 w-1/3 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
              <Skeleton className="mt-1 h-4 w-1/2 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
              <Skeleton className="mt-3 h-4 w-1/2 font-press-serif text-sm italic text-muted-foreground" />
            </div>
            <div className="border-2 border-foreground bg-card press-shadow p-4 sm:p-6">
              <Skeleton className="h-5 w-1/3 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
              <Skeleton className="mt-1 h-4 w-1/2 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
              <Skeleton className="mt-3 h-3 w-full font-teletype text-xs text-muted-foreground" />
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <div className="border-2 border-foreground bg-card press-shadow p-4 sm:p-6">
              <Skeleton className="h-5 w-1/3 font-teletype text-2xs font-bold uppercase tracking-widest text-primary" />
              <Skeleton className="mt-1 h-3 w-1/2 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
              <div className="mt-3 space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="shrink-0 h-4 w-4 text-primary" />
                    <Skeleton className="h-3 w-1/3 text-muted-foreground" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
