import Link from "next/link";
import type { DeskCheckin, EventAttendance, EventItem } from "../types";
import EditEventButton from "./EditEventButton";
import EventImage from "./EventImage";
import { LiveAttendanceGateway } from "./LiveAttendanceGateway";

interface EventHeroProps {
  event: EventItem;
  attendance: EventAttendance;
  /** Latest desk rows for the gateway's feed. */
  initialRecent?: DeskCheckin[];
}

/** Keeps the lead copy inside the hero's height budget. */
const DESCRIPTION_LIMIT = 280;

function clampDescription(text: string) {
  if (text.length <= DESCRIPTION_LIMIT) return text;
  return `${text.slice(0, DESCRIPTION_LIMIT).replace(/\s+\S*$/, "")}…`;
}

export default function EventHero({
  event,
  attendance,
  initialRecent = [],
}: EventHeroProps) {
  const categoryLabel = (event.category?.label ?? "CAMPUS EVENT").toUpperCase();
  const organizerLabel = (
    event.organizer ??
    event.host ??
    "CIT ACADEMIC GATEWAY"
  ).toUpperCase();
  const locationLabel = (event.location ?? "CIT CAMPUS").toUpperCase();
  const eventDateFormatted = new Date(event.start_date)
    .toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();

  const description =
    event.description ??
    event.content ??
    "Join students, faculty, and participants for this scheduled university gathering. Access event details, requirements, and attendance guidelines below.";

  return (
    <section className="grid grid-cols-1 gap-8 border-b-4 border-foreground pb-8 lg:max-h-[54rem] lg:grid-cols-12">
      {/* ── LEFT 8 COLS: LEAD EVENT SPOTLIGHT ── */}
      <article className="lg:col-span-8 flex min-h-0 flex-col justify-between overflow-hidden border-b border-foreground pb-8 lg:max-h-[52rem] lg:border-b-0 lg:border-r-2 lg:pb-0 lg:pr-8">
        <div className="min-h-0 lg:flex-1 lg:overflow-hidden">
          {/* Category badge & banner */}
          <div className="flex items-center justify-between bg-foreground text-background px-3 py-1 mb-3 font-[family-name:var(--font-teletype)] text-xs uppercase tracking-widest font-bold">
            <span className="flex items-center gap-1.5 text-background">
              <span className="bg-primary text-primary-foreground px-1.5 py-0.5">
                FEATURED
              </span>
              <span>EVENT: {categoryLabel}</span>
            </span>
            <span className="text-background/70 text-2xs">CAMPUS PORTAL</span>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl font-grotesque font-bold uppercase tracking-tight text-foreground leading-[0.92] mb-3">
            {event.title}
          </h2>

          <div className="flex flex-wrap items-baseline gap-3 mb-4 pb-2 border-b border-foreground text-xs font-[family-name:var(--font-teletype)] text-muted-foreground">
            <span className="bg-primary text-primary-foreground px-1.5 py-0.5 font-bold uppercase text-[10px]">
              ORGANIZER: {organizerLabel}
            </span>
            <span>VENUE: {locationLabel}</span>
            <span className="ml-auto font-bold text-foreground">
              {eventDateFormatted}
            </span>
          </div>

          {/* Photo banner */}
          <div className="relative border-2 border-foreground bg-foreground p-1 mb-4">
            <div className="relative h-64 w-full overflow-hidden filter grayscale contrast-125 sm:h-80 lg:h-60 xl:h-80">
              <EventImage
                event={event}
                className="h-full w-full"
                priority
                sizes="(max-width: 1024px) 100vw, 65vw"
              />
              <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-50 pointer-events-none" />
            </div>
            <div className="bg-secondary text-foreground font-[family-name:var(--font-teletype)] text-[11px] p-2 border-t-2 border-foreground flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
              <span className="font-[family-name:var(--font-press-serif)] italic text-xs">
                FIGURE 1 — Venue &amp; scheduled program location for{" "}
                {event.title}.
              </span>
              <span className="font-[family-name:var(--font-teletype)] font-bold text-primary text-[10px] uppercase">
                EVENT ID #{event.id.slice(0, 6).toUpperCase()}
              </span>
            </div>
          </div>

          {/* Two-column copy */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 text-[15px] leading-relaxed text-foreground font-[family-name:var(--font-press-serif)] pt-1">
            <p className="font-press-serif press-drop-cap text-justify leading-relaxed">
              {clampDescription(description)}
            </p>
            <div className="flex flex-col justify-between">
              <p className="mb-3 text-justify leading-relaxed">
                Registered students and attendees should check in upon arrival
                at the venue gate for event credit and attendance logging.
              </p>
              <div className="border-l-4 border-primary pl-3 py-1.5 bg-accent text-xs font-[family-name:var(--font-teletype)] text-foreground tracking-wide">
                “STUDENTS MUST PRESENT A VALID CIT STUDENT ID AT THE ENTRANCE
                FOR ATTENDANCE CONFIRMATION.”
              </div>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="mt-6 pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/events/${event.slug}`}
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <span>VIEW EVENT DETAILS</span>
            </Link>
            <Link
              href={`/events/${event.id}/login`}
              className="border-2 border-foreground bg-card px-4 py-2 font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              EVENT GATE LOG IN
            </Link>
            <EditEventButton event={event} variant="press" />
          </div>
          <div className="text-[11px] font-bold text-muted-foreground uppercase">
            EVENT REF: #{event.id.slice(0, 6).toUpperCase()}
          </div>
        </div>
      </article>

      <aside className="flex min-h-0 flex-col lg:col-span-4 lg:max-h-[52rem]">
        <LiveAttendanceGateway
          event={event}
          attendance={attendance}
          initialRecent={initialRecent}
        />
      </aside>
    </section>
  );
}
