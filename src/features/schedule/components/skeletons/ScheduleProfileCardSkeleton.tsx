import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `ScheduleProfileCard` — mirrors the dossier header
 *  and metric grid without depending on user data. */
export default function ScheduleProfileCardSkeleton() {
  return (
    <>
      <div className="hidden print:block border-b-2 border-black pb-3 text-center font-press-serif">
        <h1 className="font-grotesque text-2xl font-bold uppercase tracking-wider text-black">
          Aklan State University — College of Industrial Technology
        </h1>
        <p className="font-press-serif text-sm italic text-black/80">
          Official Weekly Class Timetable • Academic Year 2026–27
        </p>
      </div>

      <section className="border-2 border-foreground bg-card p-3 press-shadow sm:p-4 print:border-black print:press-shadow-none">
        <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
          <div className="flex-1 space-y-2 border-b border-foreground/30 pb-3 lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
              <Skeleton className="h-8 w-3/4 font-grotesque" />
              <Skeleton className="h-6 w-24" />
            </div>

            <p className="font-press-serif text-xs italic text-muted-foreground">
              <Skeleton className="h-4 w-full" />
            </p>

            <div className="grid grid-cols-2 gap-3 border-t border-dashed border-foreground/30 pt-2 sm:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i}>
                  <Skeleton className="mb-1 h-3 w-16" />
                  <Skeleton className="h-3 w-full" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex w-full flex-col justify-between gap-2 font-teletype text-2xs lg:w-80 print:hidden">
            <div>
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-6 w-full border-2 border-foreground bg-secondary/50 p-1.5 text-center" />
            </div>

            <div className="space-y-1.5">
              <Button variant="default" size="lg" disabled className="w-full font-teletype text-xs font-bold uppercase press-shadow-sm">
                <Printer className="h-4 w-4" />
                <Skeleton className="h-3 w-24" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
