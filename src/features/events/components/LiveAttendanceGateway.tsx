"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { cn } from "@/lib/utils";
import { getRecentCheckinsAction } from "../action/desk-checkin";
import { createDebouncer, subscribeToAttendance } from "../utils";
import type { DeskCheckin, EventAttendance, EventItem } from "../types";
import { EventAttendanceStats } from "./EventAttendanceStats";
import { EventCheckInButtons } from "./EventCheckInButtons";
import LiveActivityFeed from "./LiveActivityFeed";

interface LiveAttendanceGatewayProps {
  event: EventItem;
  attendance: EventAttendance;
  /** Latest desk rows so the feed opens with names instead of placeholders. */
  initialRecent?: DeskCheckin[];
  /** Students can't operate the gate terminals. */
  isStudent?: boolean;
  className?: string;
}

/**
 * The one live attendance card used by the events desk and the event detail
 * page: presence counter, gate lookup, totals, and the recent-scan feed.
 */
export function LiveAttendanceGateway({
  event,
  attendance,
  initialRecent = [],
  isStudent = false,
  className,
}: LiveAttendanceGatewayProps) {
  const router = useRouter();
  const [manualId, setManualId] = useState("");
  const [present, setPresent] = useState(attendance.present);

  // Keep the presence counter live: realtime taps plus a slow poll fallback.
  useEffect(() => {
    let cancelled = false;
    let inflight = false;

    const fetchCount = async () => {
      if (inflight || cancelled) return;
      inflight = true;
      try {
        const data = await getRecentCheckinsAction(event.id);
        if (!cancelled && data.success) {
          setPresent(data.attendance.present);
        }
      } catch {
        // Keep the last known count on network failure.
      } finally {
        inflight = false;
      }
    };

    const debouncedFetch = createDebouncer();
    const unsubscribe = subscribeToAttendance(
      event.id,
      "attendance-count",
      () => debouncedFetch.schedule(() => void fetchCount()),
    );

    const timer = window.setInterval(fetchCount, 30000);
    void fetchCount();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      debouncedFetch.cancel();
      unsubscribe();
    };
  }, [event.id]);

  const digits = String(present).padStart(4, "0").split("");
  const capacity =
    event.capacity_total && event.capacity_total > 0
      ? event.capacity_total
      : 400;
  const percentOccupied = Math.min(
    100,
    Math.round((present / capacity) * 100),
  );

  const handleManualStamp = (e: React.FormEvent) => {
    e.preventDefault();
    const query = manualId.trim();
    if (!query) return;
    router.push(`/events/${event.id}/login?q=${encodeURIComponent(query)}`);
  };

  return (
    <Card className={cn("gap-0 py-0", className)}>
      <PanelHeader
        tone="crimson"
        title="Live Attendance Gateway"
        subtitle="Check-in and check-out desk"
        actions={
          <span className="inline-flex items-center gap-1.5 border border-primary-foreground/50 px-1.5 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wide">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary-foreground" />
            </span>
            Online
          </span>
        }
      />

      <CardContent className="flex flex-col gap-4 px-4 py-4">
        {/* PRESENCE COUNTER */}
        <div className="border-2 border-foreground bg-secondary/60 px-3 py-3 text-center">
          <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
            Current checked-in attendees
          </p>
          <div className="my-2 flex items-center justify-center gap-1.5">
            {digits.map((digit, idx) => (
              <span
                key={idx}
                className={cn(
                  "nixie-digit min-w-9 border-2 border-foreground px-2 py-0.5 font-teletype text-3xl font-bold sm:text-4xl",
                  idx === digits.length - 1 && "text-primary",
                )}
              >
                {digit}
              </span>
            ))}
          </div>
          <p className="font-teletype text-micro font-bold uppercase tracking-label-wide text-muted-foreground">
            Attendance: {percentOccupied}% of capacity
          </p>
          <div className="mt-2 h-2.5 border border-foreground bg-border p-0.5">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${percentOccupied}%` }}
            />
          </div>
        </div>

        {/* GATE LOOKUP */}
        {!isStudent && (
          <div className="flex flex-col gap-2">
            <label
              htmlFor={`gate-lookup-${event.id}`}
              className="font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground"
            >
              Enter a student ID
            </label>
            <form onSubmit={handleManualStamp} className="flex gap-1.5">
              <input
                id={`gate-lookup-${event.id}`}
                type="text"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="STUDENT ID"
                className="w-full min-w-0 border-2 border-foreground bg-background px-2.5 py-1.5 font-teletype text-xs font-bold uppercase tracking-label-wide text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 border-2 border-foreground bg-foreground px-3 font-teletype text-micro font-bold uppercase tracking-label-wider text-background transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                Enter
              </button>
            </form>
            <EventCheckInButtons eventId={event.id} />
          </div>
        )}

        <EventAttendanceStats
          present={present}
          departed={attendance.departed}
          total={present + attendance.departed}
        />

        <div className="border-t-2 border-foreground pt-3">
          <LiveActivityFeed eventId={event.id} initialRecent={initialRecent} />
        </div>
      </CardContent>
    </Card>
  );
}
