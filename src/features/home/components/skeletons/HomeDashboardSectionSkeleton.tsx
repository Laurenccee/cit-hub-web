import { Skeleton } from "@/components/ui/skeleton";
import ClassScheduleCardSkeleton from "./ClassScheduleCardSkeleton";
import UpcomingEventsCardSkeleton from "./UpcomingEventsCardSkeleton";

/** Loading state for `HomeDashboardSection` — mirrors the dashboard layout
 *  without depending on upcoming events data. */
export default function HomeDashboardSectionSkeleton() {
  return (
    <section className="flex flex-col gap-6">
      <div className="border-b-4 border-foreground pb-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <Skeleton className="h-5 w-24 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
            <Skeleton className="mt-0.5 h-10 w-1/3 font-grotesque text-3xl sm:text-4xl font-bold uppercase tracking-tight leading-none text-foreground" />
          </div>
          <Skeleton className="shrink-0 h-8 border border-foreground px-2 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-wider text-foreground" />
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <ClassScheduleCardSkeleton />
        <UpcomingEventsCardSkeleton />
      </div>
    </section>
  );
}
