"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DeskCheckin, EventAttendance, EventItem } from "../types";
import { getRecentCheckinsAction } from "../action/desk-checkin";
import { createDebouncer } from "../utils";
import EditEventButton from "./EditEventButton";
import EventImage from "./EventImage";

interface EventHeroProps {
  event: EventItem;
  attendance: EventAttendance;
}

interface DisplayRecord {
  name: string;
  card: string;
  dept: string;
  tag: string;
  tagType: "in" | "out" | "faculty";
  time: string;
}

function formatTimeStr(dateStr?: string | null) {
  if (!dateStr) return "10:42:15";
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? "10:42:15" : d.toTimeString().split(" ")[0];
}

const DEFAULT_COLLEGE_RECORDS: DisplayRecord[] = [
  {
    name: "DELA CRUZ, JUAN",
    card: "ID #2023-0104",
    dept: "BSIT",
    tag: "CHECK-IN",
    tagType: "in",
    time: "10:42:15",
  },
  {
    name: "SANTOS, MARIA",
    card: "ID #2022-0451",
    dept: "BSCS",
    tag: "CHECK-IN",
    tagType: "in",
    time: "10:41:02",
  },
  {
    name: "REYES, CARLOS (PROF.)",
    card: "FACULTY #F-0042",
    dept: "CCS",
    tag: "FACULTY",
    tagType: "faculty",
    time: "10:39:48",
  },
  {
    name: "GARCIA, ANA",
    card: "ID #2024-1189",
    dept: "BSIS",
    tag: "CHECK-OUT",
    tagType: "out",
    time: "10:37:11",
  },
];

function mapRecentCheckins(recent?: (DeskCheckin | unknown)[]): DisplayRecord[] {
  if (!recent || recent.length === 0) return DEFAULT_COLLEGE_RECORDS;
  return (recent as DeskCheckin[]).slice(0, 4).map((r) => {
    const student = r.student;
    const isCheckIn = Boolean(r.check_in) && !r.check_out;
    const time = formatTimeStr(isCheckIn ? r.check_in : r.check_out);
    const name = student
      ? `${student.last_name?.toUpperCase()}, ${student.first_name?.toUpperCase()}`
      : `STUDENT #${r.id.slice(0, 5).toUpperCase()}`;
    const dept = student?.course_code ?? student?.major_code ?? "CIT";
    const card = student?.student_id ? `ID #${student.student_id}` : `REF #${r.id.slice(0, 5)}`;
    return {
      name,
      card,
      dept,
      tag: isCheckIn ? "CHECK-IN" : "CHECK-OUT",
      tagType: isCheckIn ? "in" : "out",
      time,
    };
  });
}

export default function EventHero({ event, attendance }: EventHeroProps) {
  const router = useRouter();
  const [manualId, setManualId] = useState("");
  const [currentPresent, setCurrentPresent] = useState(attendance.present);
  const [recentRecords, setRecentRecords] = useState<DisplayRecord[]>(() =>
    mapRecentCheckins(attendance.recent),
  );

  // Calculate Nixie digits from present count (padded to 4 digits)
  const digits = String(currentPresent).padStart(4, "0").split("");
  const capacity = event.capacity_total && event.capacity_total > 0 ? event.capacity_total : 400;
  const percentOccupied = Math.min(100, Math.round((currentPresent / capacity) * 100));

  // Real-time polling & sync
  useEffect(() => {
    let cancelled = false;
    const fetchRecent = async () => {
      try {
        const data = await getRecentCheckinsAction(event.id);
        if (cancelled || !data.success) return;
        setCurrentPresent(data.attendance.present);
        if (data.checkins && data.checkins.length > 0) {
          setRecentRecords(mapRecentCheckins(data.checkins));
        }
      } catch {
        // keep existing rows
      }
    };

    const debouncedFetch = createDebouncer();
    let unsubscribe: (() => void) | undefined;

    void import("@/lib/supabase/client").then(({ createClient }) => {
      if (cancelled) return;
      const supabase = createClient();
      const channel = supabase
        .channel(`attendance-feed:${event.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "event_attendance",
            filter: `event_id=eq.${event.id}`,
          },
          () => debouncedFetch.schedule(() => void fetchRecent()),
        )
        .subscribe();
      unsubscribe = () => void supabase.removeChannel(channel);
    });

    const timer = window.setInterval(fetchRecent, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      debouncedFetch.cancel();
      unsubscribe?.();
    };
  }, [event.id]);

  const handleManualStamp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    router.push(`/events/${event.id}/login?q=${encodeURIComponent(manualId.trim())}`);
  };

  const categoryLabel = (event.category?.label ?? "CAMPUS EVENT").toUpperCase();
  const organizerLabel = (event.organizer ?? event.host ?? "CIT ACADEMIC GATEWAY").toUpperCase();
  const locationLabel = (event.location ?? "CIT CAMPUS").toUpperCase();
  const eventDateFormatted = new Date(event.start_date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).toUpperCase();

  const description =
    event.description ??
    event.content ??
    "Join students, faculty, and participants for this scheduled university gathering. Access event details, requirements, and attendance guidelines below.";

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b-4 border-foreground pb-8">
      {/* ── LEFT 8 COLS: LEAD EVENT SPOTLIGHT ── */}
      <article className="lg:col-span-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r-2 border-foreground lg:pr-8 pb-8 lg:pb-0">
        <div>
          {/* Category badge & banner */}
          <div className="flex items-center justify-between bg-foreground text-background px-3 py-1 mb-3 font-[family-name:var(--font-teletype)] text-xs uppercase tracking-widest font-bold">
            <span className="flex items-center gap-1.5 text-background">
              <span className="bg-primary text-primary-foreground px-1.5 py-0.5">FEATURED</span>
              <span>EVENT: {categoryLabel}</span>
            </span>
            <span className="text-background/70 text-2xs">CAMPUS PORTAL</span>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl font-grotesque font-bold uppercase tracking-tight text-foreground leading-[0.92] mb-3">
            {event.title}
          </h2>

          <div className="flex flex-wrap items-baseline gap-3 mb-4 pb-2 border-b border-foreground text-xs font-[family-name:var(--font-teletype)] text-muted-foreground">
            <span className="bg-primary text-primary-foreground px-1.5 py-0.5 font-bold uppercase text-[10px]">
              ORGANIZER: {organizerLabel}
            </span>
            <span>VENUE: {locationLabel}</span>
            <span className="ml-auto font-bold text-foreground">{eventDateFormatted}</span>
          </div>

          {/* Photo banner */}
          <div className="relative border-2 border-foreground bg-foreground p-1 mb-4">
            <div className="relative h-64 sm:h-80 w-full overflow-hidden filter grayscale contrast-125">
              <EventImage
                event={event}
                className="h-full w-full"
                priority
                sizes="(max-width: 1024px) 100vw, 65vw"
              />
              <div className="absolute inset-0 press-halftone mix-blend-multiply opacity-50 pointer-events-none" />
            </div>
            <div className="bg-secondary text-foreground font-[family-name:var(--font-teletype)] text-[11px] p-2 border-t-2 border-foreground flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
              <span className="font-[family-name:var(--font-press-serif)] italic text-xs">
                FIGURE 1 — Venue &amp; scheduled program location for {event.title}.
              </span>
              <span className="font-[family-name:var(--font-teletype)] font-bold text-primary text-[10px] uppercase">
                EVENT ID #{event.id.slice(0, 6).toUpperCase()}
              </span>
            </div>
          </div>

          {/* Two-column copy */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[15px] leading-relaxed text-foreground font-[family-name:var(--font-press-serif)] pt-1">
            <p className="press-drop-cap text-justify leading-relaxed">
              {description}
            </p>
            <div className="flex flex-col justify-between">
              <p className="mb-3 text-justify leading-relaxed">
                Registered students and attendees should check in upon arrival at the venue gate for event credit and attendance logging.
              </p>
              <div className="border-l-4 border-primary pl-3 py-1.5 bg-accent text-xs font-[family-name:var(--font-teletype)] text-foreground tracking-wide">
                “STUDENTS MUST PRESENT A VALID CIT STUDENT ID OR REGISTERED RFID CARD AT THE ENTRANCE FOR ATTENDANCE CONFIRMATION.”
              </div>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="mt-6 pt-4 border-t-2 border-foreground flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/events/${event.slug}`}
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <span>VIEW EVENT DETAILS</span>
            </Link>
            <Link
              href={`/events/${event.id}/login`}
              className="border-2 border-foreground hover:bg-foreground hover:text-background text-foreground px-4 py-2 font-bold uppercase tracking-wider transition-colors"
            >
              EVENT GATE LOG IN
            </Link>
            <EditEventButton event={event} variant="press" />
          </div>
          <div className="text-[11px] font-bold text-muted-foreground uppercase">
            EVENT REF: #{event.id.slice(0, 6).toUpperCase()}
          </div>
        </div>
      </article>

      {/* ── RIGHT 4 COLS: LIVE ROLLCALL & ATTENDANCE TERMINAL ── */}
      <aside className="lg:col-span-4 flex flex-col justify-between">
        <div>
          {/* Station Wrapper */}
          <div className="border-4 border-foreground bg-card press-shadow-heavy mb-6">
            <div className="bg-primary text-primary-foreground px-3 py-2 border-b-2 border-foreground flex items-center justify-between">
              <div>
                <h3 className="font-[family-name:var(--font-grotesque)] font-bold text-lg uppercase tracking-wide leading-none">
                  LIVE ATTENDANCE GATE
                </h3>
                <span className="font-[family-name:var(--font-teletype)] text-[9px] uppercase tracking-wider opacity-80">
                  TERMINAL: MAIN CAMPUS GATE
                </span>
              </div>
              <div className="bg-background text-primary font-[family-name:var(--font-teletype)] text-[10px] font-bold px-2 py-0.5 border border-foreground">
                SCANNER ON-LINE
              </div>
            </div>

            {/* Counter Panel */}
            <div className="p-4 bg-secondary/60 border-b-2 border-foreground text-center">
              <span className="font-[family-name:var(--font-teletype)] text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                CURRENT CHECKED-IN ATTENDEES
              </span>
              <div className="flex justify-center items-center gap-2 my-2">
                {digits.map((digit, idx) => (
                  <span
                    key={idx}
                    className={`nixie-digit font-[family-name:var(--font-teletype)] text-4xl sm:text-5xl font-bold px-3 py-1 border-2 border-foreground ${idx === digits.length - 1 ? "text-primary" : ""
                      }`}
                  >
                    {digit}
                  </span>
                ))}
              </div>
              <div className="font-[family-name:var(--font-teletype)] text-[11px] text-foreground/80 mt-2">
                VENUE CAPACITY: <strong className="text-foreground">{capacity} SEATS</strong> ({percentOccupied}% OCCUPIED)
              </div>
              <div className="w-full bg-border h-3 border border-foreground mt-2 p-0.5">
                <div
                  className="bg-primary h-full transition-all duration-500"
                  style={{ width: `${percentOccupied}%` }}
                />
              </div>
            </div>

            {/* Attendance Roster Log */}
            <div className="p-3">
              <div className="flex justify-between items-center font-[family-name:var(--font-teletype)] text-[10px] uppercase font-bold text-muted-foreground border-b-2 border-foreground pb-1 mb-2">
                <span>STUDENT RECORD / ATTENDEE</span>
                <span>TIME</span>
              </div>
              <ul className="space-y-2 font-[family-name:var(--font-teletype)] text-xs divide-y divide-dashed divide-border">
                {recentRecords.map((r, i) => (
                  <li key={i} className="pt-1.5 flex items-start justify-between">
                    <div>
                      <span className={`font-bold block ${r.tagType === "faculty" ? "text-primary" : "text-foreground"}`}>
                        {r.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {r.card} • {r.dept}
                      </span>
                    </div>
                    <div className="text-right">
                      {r.tagType === "faculty" ? (
                        <span className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5">
                          FACULTY
                        </span>
                      ) : r.tagType === "in" ? (
                        <span className="bg-foreground text-background text-[9px] font-bold px-1.5 py-0.5">
                          CHECK-IN
                        </span>
                      ) : (
                        <span className="border border-foreground text-foreground text-[9px] font-bold px-1.5 py-0.5">
                          CHECK-OUT
                        </span>
                      )}
                      <span className="block text-[10px] text-muted-foreground mt-0.5">{r.time}</span>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Manual Input */}
              <div className="mt-4 pt-3 border-t-2 border-foreground">
                <label className="block font-[family-name:var(--font-teletype)] text-[10px] font-bold uppercase tracking-wider text-foreground mb-1">
                  MANUAL STUDENT ID / RFID LOOKUP:
                </label>
                <form onSubmit={handleManualStamp} className="flex gap-1.5">
                  <input
                    type="text"
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    placeholder="ENTER STUDENT ID OR CARD UID..."
                    className="w-full font-[family-name:var(--font-teletype)] text-xs bg-secondary/50 border-2 border-foreground px-2.5 py-1.5 focus:border-primary focus:outline-none uppercase font-bold text-foreground tracking-wider placeholder:text-muted-foreground/60"
                  />
                  <button
                    type="submit"
                    className="bg-foreground hover:bg-primary text-background font-[family-name:var(--font-teletype)] text-xs px-4 font-bold uppercase tracking-widest transition-colors shrink-0"
                  >
                    ENTER
                  </button>
                </form>
                {/* Gate links */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-[family-name:var(--font-teletype)] text-[10px] uppercase font-bold">
                  <Link
                    href={`/events/${event.id}/login`}
                    className="border border-foreground py-1 text-center hover:bg-foreground hover:text-background transition-colors"
                  >
                    LOG IN GATE
                  </Link>
                  <Link
                    href={`/events/${event.id}/logout`}
                    className="border border-foreground py-1 text-center hover:bg-foreground hover:text-background transition-colors"
                  >
                    LOG OUT GATE
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* System Seal */}
          <div className="border-2 border-dashed border-foreground p-3 text-center bg-card">
            <div className="inline-block border border-foreground px-3 py-0.5 font-[family-name:var(--font-teletype)] text-[10px] font-bold uppercase tracking-widest text-primary mb-1">
              CIT EVENT ATTENDANCE SYSTEM
            </div>
            <p className="font-[family-name:var(--font-press-serif)] italic text-xs text-muted-foreground leading-snug">
              Attendance records are verified in real time and synced with the university student portal ledger.
            </p>
          </div>
        </div>
      </aside>
    </section>
  );
}
