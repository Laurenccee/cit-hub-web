import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { formatDateShort } from "@/utils/formatters";
import EventImage from "./EventImage";
import { EventCategoryBadge } from "./EventCategoryBadge";
import type { EventItem } from "../types";

function RelatedEventCard({ event }: { event: EventItem }) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex h-full flex-col border-2 border-foreground bg-card press-shadow transition-colors hover:border-primary"
    >
      <div className="relative h-36 w-full overflow-hidden border-b-2 border-foreground bg-foreground">
        <EventImage
          event={event}
          className="absolute inset-0 h-full w-full"
          imgClassName="filter grayscale contrast-125 transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className="pointer-events-none absolute inset-0 press-halftone opacity-30" />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5">
          <EventCategoryBadge
            color={event.category?.color}
            label={event.category?.label ?? "Event"}
          />
        </div>
        <h3 className="font-grotesque text-lg font-bold uppercase leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary">
          {event.title}
        </h3>
        <p className="mt-1.5 flex-1 font-press-serif text-xs italic leading-relaxed text-muted-foreground line-clamp-2">
          {event.description ?? "Read the full dispatch at the events desk."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t-2 border-foreground pt-2 font-teletype text-micro font-bold uppercase tracking-label-wide text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3 w-3" />
            {formatDateShort(event.start_date)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{event.location ?? "CIT Campus"}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function RelatedEvents({ events }: { events: EventItem[] }) {
  if (events.length === 0) return null;
  return (
    <section>
      <div className="border-b-4 border-foreground pb-2">
        <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-primary">
          Also on the wire
        </p>
        <h2 className="font-grotesque text-2xl font-bold uppercase tracking-tight text-foreground">
          Related Events
        </h2>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((relatedEvent) => (
          <RelatedEventCard key={relatedEvent.id} event={relatedEvent} />
        ))}
      </div>
    </section>
  );
}
