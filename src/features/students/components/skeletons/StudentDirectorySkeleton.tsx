import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { SearchForm } from "@/components/shared/listing/SearchForm";

/** Loading state for `StudentDirectory` — mirrors the student registry page
 *  (header, search, table rows, pagination) without depending on directory data. */
export default function StudentDirectorySkeleton() {
  return (
    <section className="space-y-6 pt-2">
      <ListingHeader
        eyebrow="Student Registry"
        title="Class Directory & Seat Roll"
        actions={
          <>
            <SearchForm
              action="/student"
              search=""
              placeholder="SEARCH STUDENTS..."
              ariaLabel="Search students"
              className="min-w-[220px] flex-1 md:flex-none"
            />
            <Button variant="default" size="sm" disabled className="font-teletype text-2xs font-bold uppercase">
              <Skeleton className="h-4 w-16" />
            </Button>
          </>
        }
      />

      <div className="border-2 border-foreground bg-card press-shadow overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-foreground text-left">
              <th className="px-4 py-3 font-teletype text-xs uppercase tracking-wider text-foreground">
                <Skeleton className="h-4 w-16" />
              </th>
              <th className="px-4 py-3 font-teletype text-xs uppercase tracking-wider text-foreground whitespace-nowrap">
                <Skeleton className="h-4 w-16" />
              </th>
              <th className="px-4 py-3 font-teletype text-xs uppercase tracking-wider text-foreground">
                <Skeleton className="h-4 w-20" />
              </th>
              <th className="px-4 py-3 font-teletype text-xs uppercase tracking-wider text-foreground">
                <Skeleton className="h-4 w-20" />
              </th>
              <th className="px-4 py-3 font-teletype text-xs uppercase tracking-wider text-foreground text-right">
                <Skeleton className="h-4 w-24" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dashed divide-foreground/30">
            {[1, 2, 3, 4, 5].map((i) => (
              <tr key={i} className="transition-colors hover:bg-background">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="relative shrink-0 h-9 w-9 border-2 border-foreground bg-secondary">
                      <Skeleton className="h-5 w-5 font-teletype text-[10px] font-bold uppercase tracking-wider" />
                    </span>
                    <span className="min-w-0">
                      <Skeleton className="h-4 w-1/2 block truncate text-sm font-grotesque font-bold uppercase leading-tight tracking-wide text-foreground" />
                      <Skeleton className="mt-0.5 h-3 w-1/3 block text-micro font-teletype uppercase tracking-wider text-muted-foreground" />
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Skeleton className="h-5 w-20 inline-flex rounded-none border-2 border-foreground px-2 py-0.5 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
                </td>
                <td className="px-4 py-3">
                  <Skeleton className="h-4 w-1/2 block text-sm font-semibold text-foreground truncate" />
                  <Skeleton className="mt-1 h-3 w-1/3 block text-micro text-muted-foreground truncate" />
                </td>
                <td className="px-4 py-3">
                  <Skeleton className="h-5 w-16 flex items-center gap-2 border border-foreground/30 bg-secondary/20 px-2 py-1" />
                </td>
                <td className="whitespace-nowrap px-2 py-3 text-right">
                  <span className="inline-flex items-center justify-end gap-1">
                    <Skeleton className="h-8 w-8 border-2 border-foreground" />
                    <Skeleton className="h-8 w-8 border-2 border-foreground" />
                    <Skeleton className="h-8 w-8 border-2 border-foreground" />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-foreground/30 pt-3 font-teletype text-xs text-muted-foreground uppercase">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-1/4" />
      </div>
    </section>
  );
}
