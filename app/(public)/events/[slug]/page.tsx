import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import {
  GetDeskCheckins,
  GetEventBySlug,
  GetEventAttendance,
  GetRelatedEvents,
} from "@/features/events/action/queries";
import { EventDetailHero } from "@/features/events/components/EventDetailHero";
import EventAttendanceTable from "@/features/events/components/EventAttendanceTable";
import { EventAboutCard } from "@/features/events/components/EventAboutCard";
import { EventDetailsCard } from "@/features/events/components/EventDetailsCard";
import { RelatedEvents } from "@/features/events/components/RelatedEvents";
import { LiveAttendanceGateway } from "@/features/events/components/LiveAttendanceGateway";
import { EventsWireTicker } from "@/features/events/components/EventsWireTicker";
import { getViewerRoleId } from "@/actions";
import { ROLES } from "@/utils/constants/roles";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function EventDetailPage({
  params,
}: EventDetailPageProps) {
  const { slug } = await params;

  const eventResult = await GetEventBySlug(slug);
  if (!eventResult.success || !eventResult.data) {
    notFound();
  }

  const event = eventResult.data;

  const [attendance, relatedResult, viewerRoleId, checkinsResult] =
    await Promise.all([
      GetEventAttendance(event.id),
      GetRelatedEvents(event),
      getViewerRoleId(),
      GetDeskCheckins(event.id, 200),
    ]);

  const isStudent = viewerRoleId === ROLES.STUDENT;
  const relatedEvents = relatedResult.data;
  const records = checkinsResult.success ? checkinsResult.data : [];
  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <EventsWireTicker
        events={[event, ...relatedEvents]}
        todayFormatted={todayFormatted}
      />

      <Masthead
        title="The CIT TIMELINE"
        left={event.category?.label ?? "Campus Events"}
        right={todayFormatted}
      />

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 border-2 border-foreground bg-card px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
        >
          <ChevronLeft className="h-3 w-3" />
          Back to the events desk
        </Link>

        <EventDetailHero event={event} />

        <div className="grid gap-6 lg:grid-cols-sidebar">
          {/* Main column */}
          <div className="flex min-w-0 flex-col gap-6">
            <EventAboutCard event={event} />
            <EventDetailsCard event={event} />
            <RelatedEvents events={relatedEvents} />
          </div>

          {/* Live attendance rail */}
          <div className="flex min-w-0 flex-col gap-6">
            <LiveAttendanceGateway
              event={event}
              attendance={attendance}
              initialRecent={records}
              isStudent={isStudent}
              className="sticky top-24"
            />
          </div>
        </div>

        <EventAttendanceTable records={records} eventSlug={event.slug} />
      </div>
    </div>
  );
}
