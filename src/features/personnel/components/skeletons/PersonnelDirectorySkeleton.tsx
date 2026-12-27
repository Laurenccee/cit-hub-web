import { Skeleton } from "@/components/ui/skeleton";
import { SearchField } from "@/components/shared/listing/SearchField";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { Button } from "@/components/ui/button";

/** Loading state for `PersonnelDirectory` — mirrors the faculty registry page
 *  layout (header, search, filter tape, card grid) without depending on
 *  personnel data. */
export default function PersonnelDirectorySkeleton() {
  return (
    <section className="space-y-6">
      <ListingHeader
        eyebrow="Corps of Professors &amp; Departmental Directors"
        title="Faculty Registry &amp; Chair Directory"
        actions={
          <>
            <SearchField value="" placeholder="SEARCH PERSONNEL…" aria-label="Search personnel" />
            <Button variant="default" size="sm" disabled className="font-teletype text-2xs font-bold uppercase">
              <Skeleton className="h-4 w-16" />
            </Button>
          </>
        }
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="border-2 border-foreground bg-card press-shadow flex flex-col justify-between gap-0 py-0">
            <div>
              <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
                <Skeleton className="shrink-0 bg-primary px-1.5 py-0.5 font-bold text-primary-foreground" />
                <Skeleton className="min-w-0 truncate text-background/80" />
              </div>

              <div className="relative h-44 overflow-hidden border-b-2 border-foreground bg-foreground grayscale contrast-125">
                <Skeleton className="absolute inset-0 h-full w-full bg-foreground" />
                <div className="press-halftone pointer-events-none absolute inset-0 opacity-40" />
              </div>

              <div className="p-4">
                <Skeleton className="mb-1 font-teletype text-[10px] font-bold uppercase tracking-widest text-primary" />
                <Skeleton className="mt-1 h-8 w-3/4 font-grotesque text-2xl font-bold uppercase leading-tight tracking-tight text-foreground" />
                <Skeleton className="mt-2 font-teletype text-[10px] uppercase tracking-wide text-muted-foreground" />
                <Skeleton className="mt-3 line-clamp-3 h-12 font-press-serif text-sm leading-relaxed text-foreground" />

                <div className="mt-4 space-y-1 border-y border-foreground bg-background px-2 py-2 font-teletype text-xs">
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="mt-1 h-3 w-1/2" />
                  <Skeleton className="mt-1 h-3 w-1/3" />
                  <Skeleton className="mt-1 h-3 w-1/4" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
