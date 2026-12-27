import { Button } from "@/components/ui/button";
import Combobox from "@/components/shared/forms/Combobox";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `ScheduleViewControls` — mirrors the filter bar
 *  without depending on cohort options or filter state. */
export default function ScheduleViewControlsSkeleton() {
  return (
    <section className="space-y-3 border-2 border-foreground bg-secondary/30 p-3 press-shadow sm:p-4 print:hidden">
      <div className="flex flex-col justify-between gap-2 border-b-2 border-foreground/30 pb-2 md:flex-row md:items-center">
        <div className="min-w-0">
          <Skeleton className="h-5 w-20" />
          <h3 className="mt-1 font-grotesque text-base font-bold tracking-tight text-foreground uppercase sm:text-lg">
            <Skeleton className="h-5 w-1/2" />
          </h3>
          <p className="mt-0.5 font-teletype text-2xs tracking-wide text-muted-foreground uppercase">
            <Skeleton className="h-4 w-1/3" />
          </p>
        </div>

        <Button variant="outline" size="sm" disabled className="font-teletype text-2xs font-bold uppercase">
          <Skeleton className="h-4 w-28" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="min-w-36 space-y-1 lg:flex-1">
            <Skeleton className="h-4 w-1/3" />
            <Combobox
              id={`skeleton-filter-${i}`}
              value=""
              onValueChange={() => {}}
              options={[]}
              searchPlaceholder="Search…"
              size="sm"
              disabled
            />
          </div>
        ))}
        <div className="flex items-end">
          <Button variant="outline" size="sm" disabled className="h-8 w-full shrink-0 font-teletype text-2xs font-bold whitespace-nowrap uppercase sm:w-auto">
            <Skeleton className="h-4 w-16" />
          </Button>
        </div>
      </div>
    </section>
  );
}
