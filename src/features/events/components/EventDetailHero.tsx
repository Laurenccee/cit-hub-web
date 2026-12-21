import { Clock, MapPin, User } from "lucide-react";
import { formatDayDate, formatRange } from "@/utils/formatters";
import EventImage from "./EventImage";
import EditEventButton from "./EditEventButton";
import DeleteEventButton from "./DeleteEventButton";
import type { EventItem } from "../types";

function MetaCell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex min-w-0 items-center gap-1.5 font-teletype text-xs font-bold uppercase tracking-label-wide text-foreground">
        {children}
      </div>
    </div>
  );
}

/**
 * The event's front page: a press slug banner, the photo plate with the
 * headline set over it, and a three-cell dateline strip underneath.
 */
export function EventDetailHero({ event }: { event: EventItem }) {
  const categoryLabel = (event.category?.label ?? "Campus Conclave").toUpperCase();
  const organizerLabel = event.organizer ?? "CIT Academic Senate";
  const monthDay = formatDayDate(event.start_date, "MMM");
  const dayNumber = formatDayDate(event.start_date, "dd");

  return (
    <section className="border-4 border-foreground bg-card press-shadow-heavy">
      {/* SLUG BANNER */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-4 py-2 text-background">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 bg-primary px-2 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wider text-primary-foreground">
            Event Dossier
          </span>
          <span className="truncate font-teletype text-micro font-bold uppercase tracking-label-wider text-background/80">
            {categoryLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden font-teletype text-micro uppercase tracking-label-wider text-background/60 sm:inline">
            {monthDay} {dayNumber}
          </span>
          <EditEventButton
            event={event}
            variant="press"
            className="flex items-center gap-1.5 border-2 border-background/60 bg-transparent px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-background transition-colors hover:border-background hover:bg-background hover:text-foreground"
          />
          <DeleteEventButton event={event} redirectTo="/events" />
        </div>
      </div>

      {/* PHOTO PLATE + HEADLINE */}
      <div className="relative aspect-cinematic min-h-[300px] w-full overflow-hidden border-b-2 border-foreground bg-foreground sm:min-h-0">
        <EventImage
          event={event}
          className="absolute inset-0 h-full w-full"
          imgClassName="filter grayscale contrast-125"
          priority
          sizes="100vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
        <div className="pointer-events-none absolute inset-0 press-halftone opacity-25" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 text-background sm:p-6">
          <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-background/70">
            Filed by {organizerLabel}
          </p>
          <h1 className="max-w-4xl font-grotesque text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl md:text-5xl">
            {event.title}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-background/80">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3 w-3" />
              {formatRange(event.start_date, event.end_date ?? undefined)}
            </span>
            <span aria-hidden="true" className="text-background/40">
              /
            </span>
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{event.location ?? "CIT Campus"}</span>
            </span>
          </p>
        </div>
      </div>

      {/* DATELINE STRIP */}
      <div className="grid divide-y-2 divide-foreground sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
        <MetaCell label="Venue">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="leading-tight">{event.location ?? "CIT Campus"}</span>
        </MetaCell>
        <MetaCell label="Schedule">
          <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="leading-tight">
            {formatRange(event.start_date, event.end_date ?? undefined)}
          </span>
        </MetaCell>
        <MetaCell label="Host">
          <User className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="leading-tight">{event.host ?? "To be announced"}</span>
        </MetaCell>
      </div>
    </section>
  );
}
