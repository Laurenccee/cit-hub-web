import EventHero from "@/features/events/components/EventHero";
import EventsListing from "@/features/events/components/EventsListing";
import { EventsWireTicker } from "@/features/events/components/EventsWireTicker";
import {
  getEventsPageData,
  GetEventAttendance,
  GetEventCategories,
} from "@/features/events/action/queries";
import { EventAttendance } from "@/features/events/types";

export default async function EventsPage() {
  const [{ featuredEvent, events }, { data: categories }] = await Promise.all([
    getEventsPageData(),
    GetEventCategories(),
  ]);

  const heroEvent = featuredEvent ?? events[0];
  const heroAttendance: EventAttendance = heroEvent
    ? await GetEventAttendance(heroEvent.id)
    : { present: 0, departed: 0, total: 0, recent: [] };

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).toUpperCase();

  return (
    <div className="flex flex-col">
      <EventsWireTicker events={events} todayFormatted={todayFormatted} />

      <header className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-5 pb-2">
        <div className="flex justify-between items-center text-[11px] font-teletype tracking-widest uppercase border-b border-foreground pb-1 mb-2 text-muted-foreground">
          <div>CIT HUB</div>
          <div className="font-bold text-primary hidden sm:block">
            AKLAN STATE UNIVERSITY — COLLEGE OF INDUSTRIAL TECHNOLOGY
          </div>
          <div>BULETTIN</div>
        </div>

        <div className="text-center py-2 border-b-4 border-foreground">
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="h-0.5 bg-foreground w-16 hidden sm:block" />
            <span className="font-teletype text-xs uppercase tracking-[0.3em] text-primary font-bold">
              FORGING INNOVATION &amp; TECHNOLOGY
            </span>
            <span className="h-0.5 bg-foreground w-16 hidden sm:block" />
          </div>
          <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-grotesque font-bold uppercase tracking-tight text-foreground leading-none my-0">
            The CIT TIMELINE
          </h1>
          <div className="flex items-center justify-between text-xs font-teletype uppercase mt-2 pt-1 border-t border-foreground text-muted-foreground">
            <span>Pioneers</span>
            <span className="font-bold tracking-wider text-primary hidden sm:block">
              CAMPUS EVENTS, TECHNICAL EXPOS &amp; ACADEMIC ARTICLES
            </span>
            <span>{todayFormatted}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-6 space-y-8">
        {heroEvent ? (
          <EventHero event={heroEvent} attendance={heroAttendance} />
        ) : (
          <div className="border-4 border-foreground bg-card p-12 text-center press-shadow-heavy">
            <div className="inline-block border border-foreground px-3 py-0.5 font-teletype text-2xs font-bold uppercase tracking-widest text-primary mb-3">
              CAMPUS NOTICE
            </div>
            <h2 className="font-grotesque text-3xl font-bold uppercase text-foreground mb-2">
              NO CAMPUS EVENTS PUBLISHED
            </h2>
            <p className="font-press-serif text-muted-foreground max-w-md mx-auto italic text-sm">
              There are no published events currently scheduled. Check back soon for upcoming seminars, workshops, and college activities.
            </p>
          </div>
        )}

        <EventsListing events={events} categories={categories ?? []} />
      </main>
    </div>
  );
}
