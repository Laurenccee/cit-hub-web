import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { SearchForm } from "@/components/shared/listing/SearchForm";
import { LinkTabs } from "@/components/shared/listing/LinkTabs";

/** Loading state for `NewsListing` — mirrors the bulletin listing page layout
 *  (search, tabs, cards) without depending on news data. */
export default function NewsListingSkeleton() {
  return (
    <section className="space-y-6 pt-2">
      <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-2">
        <div>
          <Skeleton className="h-5 w-20 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
          <Skeleton className="mt-0.5 h-6 w-1/3 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
        </div>
        <SearchForm
          action="/bulletin"
          search=""
          placeholder="SEARCH DISPATCHES..."
          ariaLabel="Search dispatches"
          className="min-w-[220px] flex-1 md:flex-none"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-foreground pt-2">
        <LinkTabs
          ariaLabel="Bulletin sections"
          tabs={[
            { label: "ALL WIRES", href: "/bulletin", active: true },
            { label: "CAMPUS", href: "/bulletin?type=campus", active: false },
            { label: "ACADEMIC", href: "/bulletin?type=academic", active: false },
          ]}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="border-2 border-foreground bg-card press-shadow flex flex-col">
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
          </div>
        ))}
      </div>
    </section>
  );
}
