"use client";

import { useMemo, useState } from "react";
import { CalendarDays, LayoutGrid, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { subjectTypeShort, type ClassSchedule } from "../types";
import {
  computeTimeSlots,
  formatCohortCode,
  schedulesOverlapInMinutes,
  toMinutes,
} from "../utils/schedule-view";
import ScheduleMatrix from "./ScheduleMatrix";

type DayFilter = "ALL" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";
type MobileViewMode = "agenda" | "grid";

const DAY_COLUMNS = [
  { value: "MON", label: "MONDAY" },
  { value: "TUE", label: "TUESDAY" },
  { value: "WED", label: "WEDNESDAY" },
  { value: "THU", label: "THURSDAY" },
  { value: "FRI", label: "FRIDAY" },
  { value: "SAT", label: "SATURDAY" },
];

const DAY_FILTERS: Array<{ value: DayFilter; label: string }> = [
  { value: "ALL", label: "WEEK" },
  { value: "MON", label: "MON" },
  { value: "TUE", label: "TUE" },
  { value: "WED", label: "WED" },
  { value: "THU", label: "THU" },
  { value: "FRI", label: "FRI" },
  { value: "SAT", label: "SAT" },
];

interface ScheduleTimetableProps {
  schedules: ClassSchedule[];
  timeSlots: string[];
  viewLabel: string;
  isAdmin: boolean;
  lockedNotice: string | null;
  onSelectSlot: (schedule: ClassSchedule, conflicts: ClassSchedule[]) => void;
  onCreateAtSlot?: (dayOfWeek: string, startTime: string, endTime: string) => void;
  onDelete: (schedule: ClassSchedule) => void;
}

export default function ScheduleTimetable({
  schedules,
  timeSlots,
  viewLabel,
  isAdmin,
  lockedNotice,
  onSelectSlot,
  onCreateAtSlot,
  onDelete,
}: ScheduleTimetableProps) {
  const [selectedDay, setSelectedDay] = useState<DayFilter>("ALL");
  const [mobileMode, setMobileMode] = useState<MobileViewMode>("agenda");

  const dynamicTimeSlots = useMemo(
    () => computeTimeSlots(schedules, timeSlots),
    [schedules, timeSlots],
  );

  const displayedDays =
    selectedDay === "ALL"
      ? DAY_COLUMNS
      : DAY_COLUMNS.filter((day) => day.value === selectedDay);

  const scheduledDays = useMemo(
    () => new Set(schedules.map((schedule) => schedule.day_of_week)),
    [schedules],
  );

  const todayDayName = useMemo<DayFilter | null>(() => {
    const dayMap: Record<number, DayFilter> = {
      1: "MON",
      2: "TUE",
      3: "WED",
      4: "THU",
      5: "FRI",
      6: "SAT",
    };
    return dayMap[new Date().getDay()] ?? null;
  }, []);

  const schedulesByDay = useMemo(() => {
    const map = new Map<string, ClassSchedule[]>();
    for (const day of DAY_COLUMNS) {
      map.set(day.value, []);
    }
    for (const row of schedules) {
      const list = map.get(row.day_of_week);
      if (list) list.push(row);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) => toMinutes(a.start_time) - toMinutes(b.start_time),
      );
    }
    return map;
  }, [schedules]);

  // On mobile agenda when "WEEK" is active, show Today first (if Mon–Sat) followed by other days.
  const agendaDays = useMemo(() => {
    if (selectedDay !== "ALL") return displayedDays;
    if (!todayDayName) return DAY_COLUMNS;
    const todayCol = DAY_COLUMNS.find((d) => d.value === todayDayName);
    const rest = DAY_COLUMNS.filter((d) => d.value !== todayDayName);
    return todayCol ? [todayCol, ...rest] : DAY_COLUMNS;
  }, [selectedDay, displayedDays, todayDayName]);

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-2.5 border-b-2 border-foreground pb-2.5 print:border-black">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-foreground px-2 py-1 font-teletype text-xs font-bold tracking-wider text-background uppercase print:bg-black print:text-white">
              Weekly Grid
            </span>
            <span className="font-teletype text-xs text-muted-foreground uppercase print:text-black">
              {viewLabel} · {schedules.length} slot
              {schedules.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 print:hidden">
            <span className="mr-1 font-teletype text-2xs font-bold text-muted-foreground uppercase">
              Day
            </span>
            {DAY_FILTERS.map((day) => {
              const isSelected = selectedDay === day.value;
              const hasClasses =
                day.value === "ALL"
                  ? schedules.length > 0
                  : scheduledDays.has(day.value);
              const isToday = todayDayName === day.value;

              return (
                <Button
                  key={day.value}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="xs"
                  onClick={() => setSelectedDay(day.value)}
                  className="relative h-6 px-2 font-teletype text-2xs font-bold"
                >
                  <span>{day.label}</span>
                  {hasClasses && day.value !== "ALL" ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "ml-1 size-1.5 shrink-0",
                        isSelected ? "bg-primary-foreground" : "bg-primary",
                      )}
                    />
                  ) : null}
                  {isToday ? (
                    <span
                      className={cn(
                        "ml-1 border px-1 text-[9px] leading-none font-bold",
                        isSelected
                          ? "border-primary-foreground/60 text-primary-foreground"
                          : "border-primary/50 text-primary",
                      )}
                    >
                      TODAY
                    </span>
                  ) : null}
                  <span className="sr-only">
                    {isToday ? " (Today)" : ""}
                    {hasClasses && day.value !== "ALL" ? " (Has classes)" : ""}
                  </span>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Legend + mobile Agenda/Grid toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-teletype text-2xs text-muted-foreground uppercase">
            <LegendItem swatchClass="border-l-4 border-l-foreground/50 bg-slot-lecture">
              Lecture
            </LegendItem>
            <LegendItem swatchClass="border-l-4 border-l-primary bg-slot-lab">
              Laboratory
            </LegendItem>
            <LegendItem swatchClass="border-l-4 border-l-primary bg-accent/40">
              Sit-in / Added
            </LegendItem>
            <LegendItem swatchClass="border border-destructive bg-destructive">
              Overlap
            </LegendItem>
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <Button
              type="button"
              variant={mobileMode === "agenda" ? "default" : "outline"}
              size="xs"
              onClick={() => setMobileMode("agenda")}
              className="h-6 px-2 font-teletype text-2xs"
            >
              <CalendarDays className="size-3" />
              Agenda
            </Button>
            <Button
              type="button"
              variant={mobileMode === "grid" ? "default" : "outline"}
              size="xs"
              onClick={() => setMobileMode("grid")}
              className="h-6 px-2 font-teletype text-2xs"
            >
              <LayoutGrid className="size-3" />
              Grid
            </Button>
          </div>
        </div>
      </div>

      {lockedNotice ? (
        <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 px-3 py-2 font-teletype text-label leading-relaxed tracking-label text-muted-foreground uppercase print:hidden">
          {lockedNotice}
        </div>
      ) : null}

      {/* Mobile Daily Agenda View */}
      <div
        className={cn(
          "space-y-3 print:hidden",
          mobileMode === "agenda" ? "md:hidden" : "hidden",
        )}
      >
        {agendaDays.map((day) => {
          const daySlots = schedulesByDay.get(day.value) ?? [];
          const isToday = todayDayName === day.value;

          // When viewing the whole week on mobile, hide empty days unless it's Today.
          if (selectedDay === "ALL" && daySlots.length === 0 && !isToday) {
            return null;
          }

          return (
            <div
              key={day.value}
              className="border-2 border-foreground bg-card press-shadow"
            >
              <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-secondary px-3 py-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-grotesque text-sm font-bold tracking-wider text-foreground uppercase">
                    {day.label}
                  </h4>
                  {isToday ? (
                    <Badge variant="default" size="sm">
                      TODAY
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-teletype text-2xs text-muted-foreground uppercase">
                    {daySlots.length} {daySlots.length === 1 ? "slot" : "slots"}
                  </span>
                  {isAdmin && onCreateAtSlot ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onCreateAtSlot(day.value, "08:00", "09:00")}
                      className="h-6 px-2 font-teletype text-2xs"
                    >
                      <Plus className="size-3" />
                      Add
                    </Button>
                  ) : null}
                </div>
              </div>

              {daySlots.length === 0 ? (
                <p className="px-3 py-4 text-center font-press-serif text-xs italic text-muted-foreground">
                  No classes scheduled for {day.label.toLowerCase()}.
                </p>
              ) : (
                <ul className="divide-y divide-foreground/20">
                  {daySlots.map((slot) => {
                    const conflicts = daySlots.filter((other) =>
                      schedulesOverlapInMinutes(slot, other),
                    );
                    const isAdded = slot.exceptionType === "added";
                    const isException = slot.isRetake || isAdded;
                    const isLab = slot.subject_type === "laboratory";
                    const teacher = slot.personnel
                      ? `${slot.personnel.first_name} ${slot.personnel.last_name}`
                      : "Unassigned";

                    return (
                      <li key={slot.id}>
                        <button
                          type="button"
                          onClick={() => onSelectSlot(slot, conflicts)}
                          className={cn(
                            "flex w-full items-start justify-between gap-3 border-l-4 p-3 text-left transition-colors hover:bg-secondary/40",
                            isException
                              ? "border-l-primary bg-accent/25"
                              : isLab
                                ? "border-l-primary bg-slot-lab"
                                : "border-l-foreground/40 bg-slot-lecture",
                          )}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-teletype text-2xs font-bold tracking-wider text-primary uppercase">
                                {slot.subjects?.code ?? "SUBJ"}
                              </span>
                              {slot.section ? (
                                <span className="font-teletype text-2xs font-medium text-muted-foreground uppercase">
                                  (
                                  {formatCohortCode({
                                    courseCode: slot.courses?.code,
                                    majorCode: slot.majors?.code,
                                    yearLevel: slot.year_level,
                                    section: slot.section,
                                  })}
                                  )
                                </span>
                              ) : null}
                              <Badge
                                variant={isLab || isException ? "default" : "outline"}
                                size="sm"
                              >
                                {isAdded
                                  ? "ADDED"
                                  : isException
                                    ? "SIT-IN"
                                    : subjectTypeShort(slot.subject_type)}
                              </Badge>
                              {conflicts.length > 0 ? (
                                <Badge variant="destructive" size="sm">
                                  OVERLAP
                                </Badge>
                              ) : null}
                            </div>
                            <p
                              className="truncate font-grotesque text-xs font-bold leading-snug text-foreground"
                              title={slot.subjects?.name ?? "Untitled Subject"}
                            >
                              {slot.subjects?.name ?? "Untitled Subject"}
                            </p>
                            <p className="font-press-serif text-xs italic text-muted-foreground">
                              {teacher} · {slot.room?.trim() || "Room TBD"}
                            </p>
                          </div>

                          <div className="shrink-0 text-right font-teletype text-2xs">
                            <span className="block border border-foreground/30 bg-background px-1.5 py-0.5 font-bold text-foreground">
                              {slot.start_time.slice(0, 5)}–
                              {slot.end_time.slice(0, 5)}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop & Print Weekly Matrix (also shown on mobile if user toggles to Grid) */}
      <div
        className={cn(
          mobileMode === "grid" ? "block" : "hidden md:block print:block",
        )}
      >
        <ScheduleMatrix
          schedules={schedules}
          timeSlots={dynamicTimeSlots}
          days={displayedDays}
          isAdmin={isAdmin}
          onSelectSlot={onSelectSlot}
          onCreateAtSlot={onCreateAtSlot}
          onDelete={onDelete}
        />
      </div>
    </section>
  );
}

function LegendItem({
  swatchClass,
  children,
}: {
  swatchClass: string;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={cn("inline-block h-3 w-3.5 border border-foreground/40", swatchClass)}
      />
      <span>{children}</span>
    </span>
  );
}
