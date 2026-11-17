"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { DeskCheckin, EventAttendanceRecord } from "../types";
import { getRecentCheckinsAction } from "../action/desk-checkin";
import { createDebouncer, subscribeToAttendance } from "../utils";

interface ScanRow {
  key: string;
  title: string;
  subtitle: string;
  program: string | null;
  direction: "in" | "out";
  elapsed: number;
  time: string;
}

function formatAgo(elapsed: number) {
  if (elapsed < 60) return `${elapsed}s ago`;
  if (elapsed < 3600) return `${Math.floor(elapsed / 60)}m ago`;
  if (elapsed < 86400) return `${Math.floor(elapsed / 3600)}h ago`;
  return `${Math.floor(elapsed / 86400)}d ago`;
}

function formatScanTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function recordToScanRow(record: DeskCheckin | EventAttendanceRecord): ScanRow {
  const isCheckIn = Boolean(record.check_in) && !record.check_out;
  const timestamp =
    (isCheckIn ? record.check_in : record.check_out) ?? record.created_at;
  const student = (record as DeskCheckin).student ?? null;

  const title = student
    ? `${student.first_name} ${student.last_name}`
    : "Unknown visitor";
  const subtitle = student?.student_id ?? "Unregistered";

  return {
    key: record.id,
    title,
    subtitle,
    program:
      student?.course_code ?? student?.course_name ?? student?.major_name ?? null,
    direction: isCheckIn ? "in" : "out",
    elapsed: Math.max(
      0,
      Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000),
    ),
    time: formatScanTime(timestamp),
  };
}

export default function LiveActivityFeed({
  eventId,
  initialRecent = [],
}: {
  eventId: string;
  initialRecent?: (DeskCheckin | EventAttendanceRecord)[];
}) {
  const [rows, setRows] = useState<ScanRow[]>(() =>
    initialRecent.slice(0, 1).map(recordToScanRow),
  );

  // Keep the "Xs ago" labels ticking.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRows((current) =>
        current.map((row) => ({ ...row, elapsed: row.elapsed + 1 })),
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Real-time taps, with a slow poll only as a fallback.
  useEffect(() => {
    let cancelled = false;
    let inflight = false;

    const fetchRecent = async () => {
      if (inflight || cancelled) return;
      inflight = true;
      try {
        const data = await getRecentCheckinsAction(eventId);
        if (cancelled) return;
        const records = (data.checkins ?? []) as DeskCheckin[];
        setRows(records.slice(0, 1).map(recordToScanRow));
      } catch {
        // Keep the last known rows on network failure.
      } finally {
        inflight = false;
      }
    };

    const debouncedFetch = createDebouncer();
    const unsubscribe = subscribeToAttendance(
      eventId,
      "attendance-feed",
      () => debouncedFetch.schedule(() => void fetchRecent()),
    );

    const timer = window.setInterval(fetchRecent, 45000);
    fetchRecent();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      debouncedFetch.cancel();
      unsubscribe();
    };
  }, [eventId]);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
          Latest activity
        </p>
        <p className="flex shrink-0 items-center gap-1.5 font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          Auto-syncing
        </p>
      </div>
      <ul className="mt-2 flex flex-col gap-1.5">
        {rows.map((row) => (
          <li
            key={row.key}
            className="border-2 border-foreground bg-card"
          >
            <div className="flex items-center justify-between gap-2 border-b border-foreground/25 bg-secondary/60 px-2 py-1 font-teletype text-micro font-bold uppercase tracking-label-wide">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5",
                  row.direction === "in"
                    ? "text-primary"
                    : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5",
                    row.direction === "in" ? "bg-primary" : "bg-muted-foreground",
                  )}
                />
                {row.direction === "in" ? "Checked in" : "Checked out"}
              </span>
              <span className="text-muted-foreground">
                {formatAgo(row.elapsed)}
              </span>
            </div>

            <div className="flex min-w-0 items-center justify-between gap-2 px-2.5 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-grotesque text-sm font-bold uppercase leading-tight tracking-tight text-foreground">
                  {row.title}
                </p>
                <p className="mt-0.5 truncate font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
                  {row.subtitle}
                  {row.program ? ` • ${row.program}` : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-teletype text-xs font-bold text-foreground">
                  {row.time}
                </p>
                <p className="font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
                  {row.direction === "in" ? "Entry" : "Exit"}
                </p>
              </div>
            </div>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="border border-dashed border-foreground/40 py-2 text-center font-press-serif text-xs italic text-muted-foreground">
            No recent activity
          </li>
        )}
      </ul>
    </div>
  );
}
