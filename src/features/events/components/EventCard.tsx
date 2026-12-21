import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { EventItem } from "../types";
import EditEventButton from "./EditEventButton";
import EventImage from "./EventImage";

interface EventCardProps {
  event: EventItem;
  priority?: boolean;
}

function formatEventTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatMonthDay(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  }).toUpperCase();
}

export default function EventCard({ event, priority = false }: EventCardProps) {
  const monthDay = formatMonthDay(event.start_date);
  const timeStr = `${formatEventTime(event.start_date)} HOURS`;
  const locationStr = (event.location ?? "CIT CAMPUS").toUpperCase();
  const categoryLabel = (event.category?.label ?? "GENERAL").toUpperCase();
  const reporterLabel = (event.organizer ?? event.host ?? "CAMPUS DESK").toUpperCase();
  const hostLabel = event.host ?? event.organizer ?? "CIT Faculty";

  const filled = event.capacity_filled ?? 0;
  const capacityTotal = event.capacity_total;
  const rollcallStatus = capacityTotal
    ? `${filled} / ${capacityTotal} CONFIRMED`
    : `${filled} ATTENDEES LOGGED`;

  const blurb =
    event.description ||
    event.content ||
    "An exhaustive practicum evaluating theoretical models, data trials, and experimental demonstrations across collegiate departments.";

  const isSpotlight = event.is_featured;

  if (isSpotlight) {
    return (
      <article className="border-4 border-primary bg-accent flex flex-col justify-between shadow-[3px_3px_0px_var(--press-crimson,#7B132B)] h-full">
        <div>
          <div className="bg-primary text-primary-foreground px-3 py-1.5 flex items-center justify-between font-teletype text-2xs font-bold tracking-widest border-b-2 border-primary">
            <span>CONCLAVE NOTICE</span>
            <span>{monthDay} • {timeStr}</span>
          </div>

          {/* Cover banner */}
          <div className="relative h-44 border-b-2 border-primary bg-foreground overflow-hidden">
            <EventImage
              event={event}
              className="h-44 w-full"
              imgClassName="filter grayscale contrast-125"
              priority={priority}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
            <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
          </div>

          <div className="p-5">
            <div className="font-teletype text-2xs uppercase text-primary font-bold tracking-wider mb-1">
              KEYNOTE ADDRESS: {organizerLabel(event)}
            </div>
            <h3 className="font-grotesque font-bold text-2xl uppercase tracking-tight text-foreground leading-tight mb-2 hover:text-primary transition-colors">
              {event.title}
            </h3>
            <div className="font-teletype text-2xs text-muted-foreground uppercase mb-2">
              LOCATION: {locationStr}
            </div>
            <p className="font-press-serif text-sm leading-relaxed text-foreground line-clamp-3 mb-3">
              {blurb}
            </p>
            <div className="border-t border-b border-primary py-2 text-xs font-teletype space-y-1 bg-background/70 px-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">HOST / LECTURER:</span>
                <span className="font-bold text-foreground">{hostLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">DISCIPLINE:</span>
                <span className="font-bold text-primary">{categoryLabel}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="p-5 pt-0 mt-auto flex items-center gap-2">
          <Button asChild size="lg" className="flex-1">
            <Link href={`/events/${event.slug}`}>Reserve Senate Pass</Link>
          </Button>
          <EditEventButton event={event} variant="icon" />
        </div>
      </article>
    );
  }

  return (
    <article className="border-2 border-foreground bg-card flex flex-col justify-between press-shadow h-full">
      <div>
        {/* Date slug banner */}
        <div className="bg-foreground text-background px-3 py-1.5 flex items-center justify-between font-teletype text-[11px] border-b-2 border-foreground">
          <span className="font-bold tracking-widest text-primary bg-card px-1.5 py-0.5 text-2xs">
            {monthDay}
          </span>
          <span className="tracking-widest text-background/80 text-2xs">
            {timeStr} • {locationStr}
          </span>
        </div>

        {/* Contrast photo banner */}
        <div className="relative h-44 border-b-2 border-foreground bg-foreground overflow-hidden">
          <EventImage
            event={event}
            className="h-44 w-full"
            imgClassName="filter grayscale contrast-125"
            priority={priority}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute inset-0 press-halftone opacity-40 pointer-events-none" />
        </div>

        {/* Content body */}
        <div className="p-4">
          <div className="font-teletype text-2xs font-bold text-primary uppercase tracking-widest mb-1">
            ARTICLE: {categoryLabel}
          </div>
          <h3 className="font-grotesque font-bold text-2xl uppercase tracking-tight text-foreground leading-tight mb-2 hover:text-primary transition-colors">
            {event.title}
          </h3>
          <div className="font-teletype text-2xs text-muted-foreground uppercase mb-2">
            REPORTER / HOST: {reporterLabel}
          </div>
          <p className="font-press-serif text-sm leading-relaxed text-foreground line-clamp-3 mb-3">
            {blurb}
          </p>
          <div className="border-t border-b border-foreground py-2 text-xs font-teletype space-y-1 bg-secondary/50 px-2 -mx-4">
            <div className="flex justify-between px-2">
              <span className="text-muted-foreground">LECTURER / VENUE:</span>
              <span className="font-bold text-foreground truncate max-w-[170px]">{hostLabel}</span>
            </div>
            <div className="flex justify-between px-2">
              <span className="text-muted-foreground">ROLLCALL STATUS:</span>
              <span className="font-bold text-primary">{rollcallStatus}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 pt-0 flex items-center gap-2">
        <Button asChild size="lg" className="flex-1">
          <Link href={`/events/${event.slug}`}>Read Article &amp; Register</Link>
        </Button>
        <EditEventButton event={event} variant="icon" />
      </div>
    </article>
  );
}

function organizerLabel(event: EventItem) {
  return (event.organizer ?? event.host ?? "KEITHSTON FOUNDATION").toUpperCase();
}
