import EventHero from "@/features/events/components/EventHero";
import EventsListing from "@/features/events/components/EventsListing";
import { EventsWireTicker } from "@/features/events/components/EventsWireTicker";
import {
  getEventsPageData,
  GetDeskCheckins,
  GetEventAttendance,
  GetEventCategories,
} from "@/features/events/action/queries";
import { EventAttendance, DeskCheckin } from "@/features/events/types";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";

export default async function EventsPage() {
  const [{ featuredEvent, events }, { data: categories }] = await Promise.all([
    getEventsPageData(),
    GetEventCategories(),
  ]);

  const heroEvent = featuredEvent ?? events[0];

  let heroAttendance: EventAttendance = {
    present: 0,
    departed: 0,
    total: 0,
    recent: [],
  };
  let heroCheckins: DeskCheckin[] = [];
  if (heroEvent) {
    const [attendanceResult, checkinsResult] = await Promise.all([
      GetEventAttendance(heroEvent.id),
      GetDeskCheckins(heroEvent.id, 20),
    ]);
    heroAttendance = attendanceResult;
    heroCheckins = checkinsResult.data;
  }

  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <EventsWireTicker events={events} todayFormatted={todayFormatted} />
      <Masthead
        title="The CIT Timeline"
        tagline="Forging Technology & Innovation Since 1928"
        topLeft="Campus and Departmental Events"
        topCenter="Aklan State University - College of Industrial Technology"
        topRight="Events Archive"
        left="Vol. XXXVI • Pioneers Folio 04"
        center="Official Events and Activities of the CIT"
        right={todayFormatted}
      />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-6 space-y-8">
        {heroEvent ? (
          <EventHero
            event={heroEvent}
            attendance={heroAttendance}
            initialRecent={heroCheckins}
          />
        ) : (
          <div className="border-4 border-foreground bg-card p-12 text-center press-shadow-heavy">
            <div className="inline-block border border-foreground px-3 py-0.5 font-teletype text-2xs font-bold uppercase tracking-widest text-primary mb-3">
              CAMPUS NOTICE
            </div>
            <h2 className="font-grotesque text-3xl font-bold uppercase text-foreground mb-2">
              NO CAMPUS EVENTS PUBLISHED
            </h2>
            <p className="font-press-serif text-muted-foreground max-w-md mx-auto italic text-sm">
              There are no published events currently scheduled. Check back soon
              for upcoming seminars, workshops, and college activities.
            </p>
          </div>
        )}
        <EventsListing events={events} categories={categories ?? []} />
      </main>
    </div>
  );
}
