import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { SearchForm } from "@/components/shared/listing/SearchForm";
import { LinkTabs } from "@/components/shared/listing/LinkTabs";

/** Loading state for `EventsListing` — mirrors the events listing page layout
 *  (search, tabs, cards) without depending on event data. */
export default function EventsListingSkeleton() {
  const tabs: { label: string; value: string }[] = [
    { label: "ALL WIRES", value: "all" },
    { label: "UPCOMING", value: "upcoming" },
    { label: "THIS WEEK", value: "week" },
    { label: "THIS MONTH", value: "month" },
  ];

  return (
    <section className="space-y-6 pt-2">
      <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-2">
        <div>
          <Skeleton className="h-5 w-20 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
          <Skeleton className="mt-0.5 h-6 w-1/3 font-grotesque text-lg font-bold uppercase tracking-tight text-foreground" />
        </div>
        <SearchForm
          action="/events"
          search=""
          placeholder="SEARCH EVENTS..."
          ariaLabel="Search events"
          className="min-w-[220px] flex-1 md:flex-none"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-foreground pt-2">
        <LinkTabs
          ariaLabel="Event schedule"
          tabs={tabs.map((tab) => ({
            label: tab.label,
            href: `/events?tab=${tab.value}`,
            active: tab.value === "all",
          }))}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="border-2 border-foreground bg-card press-shadow flex flex-col h-full">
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
              <Button variant="default" size="lg" disabled className="flex-1">
                <Skeleton className="h-4 w-1/2" />
              </Button>
              <Skeleton className="h-9 w-9 border-2 border-foreground" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
