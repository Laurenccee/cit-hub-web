"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ClassSchedule } from "../types";
import ScheduleMatrix from "./ScheduleMatrix";

type DayFilter = "ALL" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";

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
  onDelete: (schedule: ClassSchedule) => void;
}

export default function ScheduleTimetable({
  schedules,
  timeSlots,
  viewLabel,
  isAdmin,
  lockedNotice,
  onDelete,
}: ScheduleTimetableProps) {
  const [selectedDay, setSelectedDay] = useState<DayFilter>("ALL");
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

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-2 print:border-black">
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
          <span className="mr-1 font-teletype text-[10px] font-bold text-muted-foreground uppercase">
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
                variant={isSelected ? "default" : "outline"}
                size="xs"
                onClick={() => setSelectedDay(day.value)}
                className="relative h-6 px-2 font-teletype text-[10px] font-bold"
              >
                <span>{day.label}</span>
                {hasClasses && day.value !== "ALL" ? (
                  <span
                    className="ml-1 size-1 rounded-full bg-primary"
                    title="Classes scheduled on this day"
                  />
                ) : null}
                {isToday ? (
                  <span className="ml-0.5 text-[8px] opacity-75">•</span>
                ) : null}
              </Button>
            );
          })}
        </div>
      </div>

      {lockedNotice ? (
        <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 px-3 py-2 font-teletype text-[10px] leading-relaxed tracking-label text-muted-foreground uppercase print:hidden">
          {lockedNotice}
        </div>
      ) : null}

      <ScheduleMatrix
        schedules={schedules}
        timeSlots={timeSlots}
        days={displayedDays}
        isAdmin={isAdmin}
        onDelete={onDelete}
      />
    </section>
  );
}
