import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `RegistrarDeskCard` — mirrors the 4-step admin desk
 *  without depending on class section, subject, or schedule counts. */
export default function RegistrarDeskCardSkeleton() {
  return (
    <section className="space-y-2.5 border-2 border-foreground bg-card p-3 press-shadow sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Skeleton className="h-5 w-24" />
          <h3 className="mt-1 font-grotesque text-base font-bold tracking-tight text-foreground uppercase">
            <Skeleton className="h-5 w-1/2" />
          </h3>
        </div>
        <Button variant="default" size="sm" disabled className="font-teletype text-2xs font-bold uppercase">
          <Skeleton className="h-4 w-20" />
        </Button>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Button
            key={i}
            type="button"
            variant="ghost"
            disabled
            aria-current="step"
            className="h-auto w-full items-start justify-start gap-2.5 border-2 border-foreground px-2.5 py-2.5 text-left whitespace-normal bg-primary text-primary-foreground disabled:bg-secondary disabled:text-muted-foreground"
          >
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 font-teletype text-2xs font-bold border-foreground bg-secondary text-primary">
              {i}
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1.5">
                <Skeleton className="h-4 w-1/3 font-teletype text-2xs font-bold tracking-widest uppercase" />
                <Skeleton className="h-3 w-12 border border-foreground/60 px-1 font-teletype text-2xs font-bold tracking-widest uppercase" />
              </span>
              <Skeleton className="mt-0.5 block h-3 w-2/3 font-press-serif text-label normal-case italic leading-snug" />
            </span>
          </Button>
        ))}
      </div>

      <p className="border-t border-dashed border-foreground/30 pt-2 font-press-serif text-xs italic text-muted-foreground">
        <Skeleton className="h-4 w-3/4" />
      </p>
    </section>
  );
}
