import { Skeleton } from "@/components/ui/skeleton";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/shared/PanelHeader";

/** Loading state for `ClassScheduleCard` — mirrors the dashboard schedule card
 *  without depending on schedule data. */
export default function ClassScheduleCardSkeleton() {
  return (
    <div className="border-2 border-foreground bg-card p-3 press-shadow">
      <PanelHeader title="Today's Schedule" actions={null} />
      <div className="flex-1 p-3">
        <ul className="divide-y divide-dashed divide-border">
          {[1, 2, 3].map((i) => (
            <li key={i} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-foreground bg-secondary">
                <Clock className="h-4 w-4 text-primary" />
              </span>
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-1/3 font-grotesque text-sm font-bold uppercase tracking-tight text-foreground" />
                <Skeleton className="mt-0.5 h-3 w-1/2 font-teletype text-2xs uppercase tracking-wider text-muted-foreground" />
                <Skeleton className="mt-0.5 h-3 w-2/5 font-teletype text-2xs text-muted-foreground" />
              </div>
              <div className="shrink-0">
                <Skeleton className="h-6 w-20 border-2 border-foreground px-2 py-0.5 font-teletype text-xs font-bold uppercase tracking-widest text-primary" />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t-2 border-foreground p-3">
        <Button variant="outline" size="sm" disabled className="w-full">
          <Skeleton className="h-4 w-24" />
        </Button>
      </div>
    </div>
  );
}
