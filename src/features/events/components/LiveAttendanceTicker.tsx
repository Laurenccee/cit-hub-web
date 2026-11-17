"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { DeskCheckin, DeskDirection } from "../types";
import { getRecentCheckinsAction } from "../action/desk-checkin";
import { createDebouncer, subscribeToAttendance } from "../utils";

const MAX_ITEMS = 12;
/** A short roster still has to fill the track, or the loop shows a gap. */
const MIN_ITEMS = 8;

interface WireItem {
  key: string;
  name: string;
  studentId: string;
  program: string;
  state: "in" | "out";
  clock: string;
}

function clockOf(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toWireItem(row: DeskCheckin): WireItem {
  const student = row.student ?? null;
  const state: WireItem["state"] = row.check_out ? "out" : "in";

  return {
    key: row.id,
    name: student
      ? `${student.first_name} ${student.last_name}`.toUpperCase()
      : "UNKNOWN CARD",
    studentId: student?.student_id ?? "UNREGISTERED",
    program:
      student?.course_code ??
      student?.course_name ??
      student?.major_name ??
      "—",
    state,
    clock: clockOf(state === "in" ? row.check_in : row.check_out),
  };
}

function fillTrack(items: WireItem[]) {
  if (items.length === 0) return [];
  let filled = [...items];
  while (filled.length < MIN_ITEMS) filled = filled.concat(items);
  return filled;
}

function WireTrack({ items, clone = false }: { items: WireItem[]; clone?: boolean }) {
  return (
    <div
      className="flex shrink-0 items-center gap-6 pr-6"
      aria-hidden={clone || undefined}
    >
      {items.map((item, index) => (
        <span
          key={`${clone ? "b" : "a"}-${item.key}-${index}`}
          className="flex items-center gap-2 whitespace-nowrap"
        >
          <span className="font-bold text-primary">+++</span>
          <span className="font-bold text-background">{item.name}</span>
          <span className="text-background/55">{item.studentId}</span>
          <span className="text-primary/60">/</span>
          <span className="text-background/80">{item.program}</span>
          <span
            className={cn(
              "border px-1 py-px text-[9px] font-bold",
              item.state === "in"
                ? "border-background bg-background text-foreground"
                : "border-background/40 text-background/60",
            )}
          >
            {item.state === "in" ? "IN" : "OUT"}
          </span>
          <span className="text-[10px] font-normal text-background/50">
            {item.clock}
          </span>
        </span>
      ))}
    </div>
  );
}

interface LiveAttendanceTickerProps {
  eventId: string;
  initialCheckins: DeskCheckin[];
  mode: DeskDirection;
}

/**
 * The gate's wire: a running ticker of students on the attendance record,
 * refreshed from realtime writes with a slow poll as the fallback.
 */
export function LiveAttendanceTicker({
  eventId,
  initialCheckins,
  mode,
}: LiveAttendanceTickerProps) {
  const [records, setRecords] = useState<DeskCheckin[]>(() =>
    initialCheckins.slice(0, MAX_ITEMS),
  );

  useEffect(() => {
    let cancelled = false;
    let inflight = false;

    const refresh = async () => {
      if (inflight || cancelled) return;
      inflight = true;
      try {
        const data = await getRecentCheckinsAction(eventId);
        if (cancelled || !data.success) return;
        setRecords(data.checkins.slice(0, MAX_ITEMS));
      } catch {
        // Keep the last known wire when the refresh fails.
      } finally {
        inflight = false;
      }
    };

    const debounced = createDebouncer();
    const unsubscribe = subscribeToAttendance(
      eventId,
      "attendance-wire",
      () => debounced.schedule(() => void refresh()),
    );

    const timer = window.setInterval(refresh, 45000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      debounced.cancel();
      unsubscribe();
    };
  }, [eventId]);

  const items = fillTrack(records.map(toWireItem));

  return (
    <div
      className="flex select-none items-stretch overflow-hidden border-b-2 border-foreground bg-foreground font-teletype text-[11px] uppercase tracking-widest text-background"
      aria-label="Live student records at this event"
    >
      {/* Fixed wire badge */}
      <div className="z-10 flex shrink-0 items-center gap-2 border-r-2 border-foreground bg-primary px-3 py-2 font-bold text-primary-foreground sm:px-4">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
        </span>
        <span className="whitespace-nowrap text-2xs font-bold">LIVE ROSTER</span>
      </div>

      {/* Marquee viewport */}
      <div className="relative flex flex-1 items-center overflow-hidden py-2">
        {items.length > 0 ? (
          <div
            className="animate-marquee flex cursor-default items-center"
            style={{ animationDuration: `${Math.max(30, items.length * 9)}s` }}
          >
            <WireTrack items={items} />
            <WireTrack items={items} clone />
          </div>
        ) : (
          <span className="px-3 text-background/60">
            No records yet — scan a student ID to start the wire
          </span>
        )}
      </div>

      {/* Fixed desk stamp on wide screens */}
      <div className="hidden shrink-0 items-center gap-3 border-l-2 border-foreground bg-foreground px-4 py-2 text-[10px] text-background/70 md:flex">
        <span>
          {records.length} on record
        </span>
        <span>•</span>
        <span className="bg-background/10 px-1.5 py-0.5 font-bold text-background">
          {mode === "in" ? "Check-in desk" : "Check-out desk"}
        </span>
      </div>
    </div>
  );
}
