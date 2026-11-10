import { Clock, MapPin, User } from "lucide-react";
import { formatRange } from "@/utils/formatters";
import EventImage from "./EventImage";
import EditEventButton from "./EditEventButton";
import type { EventItem } from "../types";

export function EventDetailHero({ event }: { event: EventItem }) {
  return (
    <div className="relative overflow-hidden border-2 border-foreground bg-foreground">
      <EventImage
        event={event}
        className="aspect-cinematic w-full filter contrast-110"
        priority
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />
      
      {/* Top right admin edit action */}
      <div className="absolute top-4 right-4 z-10">
        <EditEventButton
          event={event}
          variant="press"
          className="bg-card text-foreground border-2 border-foreground hover:bg-primary hover:text-primary-foreground font-[family-name:var(--font-teletype)] text-xs font-bold uppercase tracking-wider px-3 py-1.5 flex items-center gap-1.5 transition-colors press-shadow"
        />
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium uppercase tracking-label font-[family-name:var(--font-teletype)]">
          <span className="bg-primary px-2.5 py-1 text-micro font-bold text-primary-foreground">
            {event.organizer ?? "CIT Academic Senate"}
          </span>
          <span className="text-white/50">•</span>
          <span className="text-white/80">
            {event.category?.label ?? "Campus Conclave"}
          </span>
        </div>
        <h1 className="mt-2 text-display text-white font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-tight">
          {event.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/80 font-[family-name:var(--font-teletype)]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {event.location ?? "CIT Campus"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {formatRange(event.start_date, event.end_date)} PST
          </span>
          <span className="inline-flex items-center gap-1.5">
            <User className="h-4 w-4" />
            Host: {event.host ?? "TBA"}
          </span>
        </div>
      </div>
    </div>
  );
}
