import Link from "next/link";
import { CalendarX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import {
  FolioFooter,
  FolioPagination,
} from "@/components/shared/listing/FolioPagination";
import { LinkTabs } from "@/components/shared/listing/LinkTabs";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { SearchForm } from "@/components/shared/listing/SearchForm";
import { buildListingHref } from "@/utils/listing";
import type { EventCategory, EventItem } from "../types";
import EventCard from "./EventCard";
import CreateEventButton from "./CreateEventButton";
import type { EventListingTab as Tab } from "../action/queries";

interface EventsListingProps {
  events: EventItem[];
  categories?: EventCategory[];
  total: number;
  page: number;
  pageCount: number;
  search: string;
  activeTab: Tab;
}

const tabs: { label: string; value: Tab }[] = [
  { label: "ALL WIRES", value: "all" },
  { label: "UPCOMING", value: "upcoming" },
  { label: "THIS WEEK", value: "week" },
  { label: "THIS MONTH", value: "month" },
];

export default function EventsListing({
  events,
  categories = [],
  total,
  page,
  pageCount,
  search,
  activeTab,
}: EventsListingProps) {
  const listingHref = (changes: Record<string, string | number | undefined>) =>
    buildListingHref("/events", {
      q: search || undefined,
      tab: activeTab === "all" ? undefined : activeTab,
      ...changes,
    });

  return (
    <section className="space-y-6 pt-2">
      <ListingHeader
        eyebrow="Schedule of Events"
        title="Campus Repertory &amp; Assembly Calendar"
        actions={
          <>
            <SearchForm
              action="/events"
              search={search}
              placeholder="SEARCH EVENTS..."
              ariaLabel="Search events"
              hiddenFields={{ tab: activeTab === "all" ? undefined : activeTab }}
              className="min-w-[220px] flex-1 md:flex-none"
            />
            {categories.length > 0 && <CreateEventButton categories={categories} />}
          </>
        }
      >
        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-foreground pt-2">
          <LinkTabs
            ariaLabel="Event schedule"
            tabs={tabs.map((tab) => ({
              label: tab.label,
              href: listingHref({
                tab: tab.value === "all" ? undefined : tab.value,
                page: undefined,
              }),
              active: activeTab === tab.value,
            }))}
          />
        </div>
      </ListingHeader>

      {events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <CardEmptyState
          icon={<CalendarX />}
          title="No article filed"
          description="No events match these inquiry parameters. Adjust the wire filters or search criteria."
          className="bg-card py-10"
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/events">Reset desk query</Link>
            </Button>
          }
        />
      )}

      {/* PRESS FOLIO PAGINATION */}
      {pageCount > 1 && (
        <FolioFooter
          status={
            <>
              Section B • Sheet {page} of {pageCount}
            </>
          }
          summary={<>{total.toLocaleString()} events in register</>}
        >
          <FolioPagination
            page={page}
            pageCount={pageCount}
            ariaLabel="Event listing sheets"
            getHref={(sheet) => listingHref({ page: sheet })}
          />
        </FolioFooter>
      )}
    </section>
  );
}
