import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { formatFullDate } from "@/utils/formatters";
import { EventCategoryBadge } from "./EventCategoryBadge";
import type { EventItem } from "../types";

function DetailLabel({ children }: { children: React.ReactNode }) {
  return (
    <dt className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
      {children}
    </dt>
  );
}

function DetailCell({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 bg-card px-3 py-2.5 ${className ?? ""}`}>
      <DetailLabel>{label}</DetailLabel>
      <dd className="mt-1 font-teletype text-xs font-bold uppercase tracking-label-wide text-foreground">
        {children}
      </dd>
    </div>
  );
}

function EventCapacity({ event }: { event: EventItem }) {
  if (!event.capacity_total) return null;
  return (
    <DetailCell label="Capacity" className="sm:col-span-2">
      {event.capacity_filled ?? 0} / {event.capacity_total}{" "}
      {event.capacity_unit ?? "spots"}
      {event.capacity_label && ` (${event.capacity_label})`}
    </DetailCell>
  );
}

export function EventDetailsCard({ event }: { event: EventItem }) {
  return (
    <Card className="gap-0 py-0">
      <PanelHeader title="Event Details" subtitle="The record card" />
      <CardContent className="px-4 py-4">
        <dl className="grid gap-px border-2 border-foreground bg-foreground sm:grid-cols-2">
          <DetailCell label="Organizer">{event.organizer ?? "CIT"}</DetailCell>
          <div className="min-w-0 bg-card px-3 py-2.5">
            <DetailLabel>Category</DetailLabel>
            <dd className="mt-1">
              <EventCategoryBadge
                color={event.category?.color}
                label={event.category?.label ?? "Campus Event"}
              />
            </dd>
          </div>
          <DetailCell label="Date &amp; Time">
            {formatFullDate(event.start_date, event.end_date ?? undefined)}
          </DetailCell>
          <DetailCell label="Location">
            {event.location ?? "CIT Campus"}
          </DetailCell>
          <EventCapacity event={event} />
        </dl>
      </CardContent>
    </Card>
  );
}
