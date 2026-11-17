import { notFound } from "next/navigation";
import {
  GetDeskCheckins,
  GetEventAttendance,
  GetEventByIdOrSlug,
} from "../action/queries";
import GateTerminal from "./GateTerminal";
import { Masthead } from "@/components/layouts/Masthead";
import { mastheadDateline } from "@/utils/formatters";
import { LiveAttendanceTicker } from "./LiveAttendanceTicker";

interface EventGatePageProps {
  params: Promise<{ slug: string }>;
  /** Which tap the terminal records: entry or exit. */
  mode: "in" | "out";
}

export default async function EventGatePage({
  params,
  mode,
}: EventGatePageProps) {
  const { slug } = await params;
  const { data: event } = await GetEventByIdOrSlug(slug);
  if (!event) notFound();

  const [{ data: checkins }, attendance] = await Promise.all([
    GetDeskCheckins(event.id, 50),
    GetEventAttendance(event.id),
  ]);

  const isLogin = mode === "in";
  const todayFormatted = mastheadDateline();

  return (
    <div className="flex flex-col">
      <LiveAttendanceTicker
        eventId={event.id}
        initialCheckins={checkins}
        mode={mode}
      />
      <Masthead
        title="The CIT TIMELINE"
        left={`Event ID ${event.id.slice(0, 8).toUpperCase()}`}
        right={todayFormatted}
      />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-6">
        <GateTerminal
          event={event}
          mode={mode}
          initialCheckins={checkins}
          initialAttendance={attendance}
        />
      </main>
    </div>
  );
}
