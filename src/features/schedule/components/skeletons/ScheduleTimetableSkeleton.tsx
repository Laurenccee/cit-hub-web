import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `ScheduleTimetable` — mirrors the weekly grid layout
 *  (period column, day columns, recess band) without depending on schedule data. */
export default function ScheduleTimetableSkeleton() {
  const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-2.5 border-b-2 border-foreground pb-2.5 print:border-black">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-1/3 font-teletype text-xs text-muted-foreground uppercase" />
          </div>

          <div className="flex flex-wrap items-center gap-1 print:hidden">
            <Skeleton className="mr-1 h-4 w-8 font-teletype text-2xs font-bold text-muted-foreground uppercase" />
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Button
                key={i}
                type="button"
                variant="outline"
                size="xs"
                disabled
                className="relative h-6 px-2 font-teletype text-2xs font-bold"
              >
                <Skeleton className="h-3 w-8" />
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-teletype text-2xs text-muted-foreground uppercase">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3.5 border border-foreground/40" />
                <Skeleton className="h-3 w-12" />
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1 md:hidden">
            <Button variant="default" size="xs" disabled className="h-6 px-2 font-teletype text-2xs">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-12" />
            </Button>
            <Button variant="outline" size="xs" disabled className="h-6 px-2 font-teletype text-2xs">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-10" />
            </Button>
          </div>
        </div>
      </div>

      {/* Locked notice placeholder */}
      <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 px-3 py-2 font-teletype text-label leading-relaxed tracking-label text-muted-foreground uppercase print:hidden">
        <Skeleton className="h-4 w-1/2" />
      </div>

      {/* Desktop & Print Weekly Matrix */}
      <div className="block md:block print:block">
        <div className="overflow-x-auto border-4 border-foreground bg-card press-shadow-heavy print:border-2 print:border-black print:press-shadow-none">
          <table className="w-full min-w-[680px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-24 sm:w-28" />
              {DAYS.map((day) => (
                <col key={day} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b-4 border-foreground bg-secondary font-teletype text-label tracking-label-wider uppercase sm:text-xs print:border-black">
                <th className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold print:border-black" scope="col">
                  <Skeleton className="h-4 w-12" />
                </th>
                {DAYS.map((day) => (
                  <th
                    key={day}
                    className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold last:border-r-0 print:border-black"
                    scope="col"
                  >
                    <Skeleton className="h-4 w-14" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-xs">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((rowIndex) => (
                <tr
                  key={rowIndex}
                  className="border-b-2 border-foreground/20 last:border-b-2 last:border-foreground/20 print:border-black/30"
                >
                  <td className="border-r-2 border-foreground bg-secondary/60 px-2 py-1 text-center align-middle font-teletype h-24">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-3 w-24" />
                  </td>
                  {DAYS.map((day, colIndex) => (
                    <td
                      key={`${rowIndex}-${colIndex}`}
                      className="border-r-2 border-foreground/20 align-middle last:border-r-0 print:border-black/20 h-24"
                    >
                      <div className="flex h-full items-center justify-center px-2 py-1">
                        <Skeleton className="h-full w-full bg-slot-lecture" />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
