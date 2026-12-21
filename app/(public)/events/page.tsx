import EventHero from "@/features/events/components/EventHero";
import EventsListing from "@/features/events/components/EventsListing";
import { EventsWireTicker } from "@/features/events/components/EventsWireTicker";
import {
  getEventsPageData,
  GetDeskCheckins,
  GetEventAttendance,
  type EventListingTab,
} from "@/features/events/action/queries";
import { EventAttendance, DeskCheckin } from "@/features/events/types";
import { Masthead } from "@/components/layouts/Masthead";
import { PageContainer } from "@/components/layouts/PageLayout";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { mastheadDateline } from "@/utils/formatters";
import { unwrapQueryResult } from "@/types/action";
import { parsePageNumber } from "@/utils/listing";

type EventsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function eventsTab(value: string | undefined): EventListingTab {
  return value === "upcoming" || value === "week" || value === "month"
    ? value
    : "all";
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const params = await searchParams;
  const search = firstParam(params.q) ?? "";
  const activeTab = eventsTab(firstParam(params.tab));
  const { featuredEvent, listing, tickerEvents, categories } =
    await getEventsPageData({
      search,
      tab: activeTab,
      page: parsePageNumber(params.page),
    });

  const heroEvent = featuredEvent ?? tickerEvents[0] ?? listing.items[0];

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
    heroCheckins = unwrapQueryResult(checkinsResult);
  }

  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <EventsWireTicker events={tickerEvents} todayFormatted={todayFormatted} />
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

      <PageContainer className="gap-8 py-6">
        {heroEvent ? (
          <EventHero
            event={heroEvent}
            attendance={heroAttendance}
            initialRecent={heroCheckins}
          />
        ) : (
          <CardEmptyState
            title="Campus notice"
            description="There are no published events currently scheduled. Check back soon for upcoming seminars, workshops, and college activities."
          />
        )}
        <EventsListing
          events={listing.items}
          categories={categories}
          total={listing.total}
          page={listing.page}
          pageCount={listing.pageCount}
          search={search}
          activeTab={activeTab}
        />
      </PageContainer>
    </div>
  );
}
