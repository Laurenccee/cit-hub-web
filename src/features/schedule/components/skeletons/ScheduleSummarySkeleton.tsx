import { BookOpen, GraduationCap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for `ScheduleSummary` — mirrors both summary cards
 *  (Subject Register + Registrar Record) without depending on subject data. */
export default function ScheduleSummarySkeleton() {
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-1 print:gap-4">
      {/* Subject Register card */}
      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-20" />
            <Badge variant="outline" size="sm" className="font-teletype text-4xs font-bold uppercase print:border-black">
              <span className="sr-only">Loading</span>
            </Badge>
          </div>
          <CardTitle className="font-grotesque text-xl font-bold uppercase text-foreground print:text-black">
            Loading subject register
          </CardTitle>
          <CardDescription className="font-press-serif text-xs italic text-muted-foreground">
            Loading curricular load…
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <CardEmptyState
            icon={<BookOpen className="size-5" />}
            title="Loading subjects…"
            description="Loading weekly syllabus and credit units."
          />
          <div className="press-scrollbar max-h-96 space-y-2.5 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="border-2 border-foreground/40 bg-secondary/15 p-2.5 font-teletype text-xs print:border-black"
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <Skeleton className="h-3 w-16 font-teletype text-2xs font-bold tracking-wider text-primary uppercase print:text-black" />
                  <Badge variant="secondary" size="sm" className="font-teletype text-2xs font-bold uppercase">
                    <Skeleton className="h-3 w-12" />
                  </Badge>
                </div>
                <div className="mt-0.5 min-w-0">
                  <Skeleton className="h-3 w-1/2 block truncate font-grotesque text-xs font-bold leading-snug text-foreground print:text-black" />
                </div>
                <div className="mt-2 space-y-1 border-t border-dashed border-foreground/20 pt-1.5 text-2xs text-muted-foreground print:text-black">
                  {[1, 2].map((j) => (
                    <div key={j} className="flex items-center justify-between gap-2 border-b border-foreground/10 pb-0.5 last:border-b-0">
                      <div className="flex items-center gap-1.5">
                        <Skeleton className="h-3 w-8 border border-foreground/30 px-1 py-px font-teletype text-4xs font-bold uppercase" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Skeleton className="h-3 w-1/3 font-bold text-foreground print:text-black" />
                        <Button variant="outline" size="xs" disabled className="print:hidden">
                          <Skeleton className="h-3 w-10" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-2 border-t-2 border-foreground pt-3 print:border-black">
          <div className="flex w-full items-center justify-between font-teletype text-2xs font-bold uppercase">
            <Skeleton className="h-3 w-1/4 text-muted-foreground print:text-black/70" />
            <Skeleton className="h-4 w-1/3 text-foreground text-sm print:text-black" />
          </div>
          <div className="flex w-full items-center justify-between font-teletype text-3xs text-muted-foreground print:text-black/70">
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-3 w-1/5" />
            <Skeleton className="h-3 w-1/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Button variant="outline" size="xs" disabled className="w-full font-teletype text-2xs font-bold uppercase print:hidden">
            <Skeleton className="h-3 w-1/2" />
          </Button>
        </CardFooter>
      </Card>

      {/* Registrar Record card */}
      <Card className="border-2 border-foreground bg-card press-shadow print:border-black print:press-shadow-none">
        <CardHeader className="border-b-2 border-foreground pb-3 print:border-black">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-20" />
            <Badge variant="outline" size="sm" className="font-teletype text-4xs font-bold uppercase print:border-black">
              <span className="sr-only">Loading</span>
            </Badge>
          </div>
          <CardTitle className="font-grotesque text-xl font-bold uppercase text-foreground print:text-black">
            Loading registrar record
          </CardTitle>
          <CardDescription className="font-press-serif text-xs italic text-muted-foreground">
            Loading term summary…
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="press-scrollbar max-h-96 space-y-2 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
            {[1, 2, 3, 4, 5].map((i) => (
              <li key={i} className="border-2 border-foreground/40 bg-secondary/15 p-2.5 print:border-black">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-teletype text-xs">
                    <Skeleton className="h-3 w-1/3 block font-grotesque text-sm font-bold text-foreground uppercase print:text-black" />
                    <Skeleton className="h-3 w-1/2 text-2xs text-muted-foreground print:text-black" />
                    <Skeleton className="mt-1 h-3 flex gap-2 text-2xs text-muted-foreground print:text-black" />
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 print:hidden">
                    <Button variant="outline" size="xs" disabled className="h-6 font-teletype text-3xs font-bold uppercase">
                      <Skeleton className="h-3 w-10" />
                    </Button>
                    <Button variant="destructive" size="xs" disabled className="h-6 font-teletype text-3xs font-bold uppercase">
                      <Skeleton className="h-3 w-10" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </div>
        </CardContent>

        <CardFooter className="mt-auto flex items-center justify-between border-t-2 border-foreground pt-3 font-teletype text-3xs text-muted-foreground uppercase print:border-black print:text-black">
          <span className="flex items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 text-primary print:text-black" />
            <Skeleton className="h-4 w-1/3" />
          </span>
          <Skeleton className="h-4 w-1/4" />
        </CardFooter>
      </Card>
    </section>
  );
}
