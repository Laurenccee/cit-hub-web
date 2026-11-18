"use client";

import { DAYS_OF_WEEK, type ClassSchedule } from "../types";
import ScheduleCell from "./ScheduleCell";

interface ScheduleMatrixProps {
  schedules: ClassSchedule[];
  timeSlots: string[];
  /** Day columns to render. Defaults to Mon–Fri. */
  days?: Array<{ value: string; label: string }>;
  isAdmin?: boolean;
  onDelete?: (schedule: ClassSchedule) => void;
  emptyLabel?: string;
}

const DEFAULT_DAYS = DAYS_OF_WEEK.map((day) => ({
  value: day.value as string,
  label: day.label,
}));

export default function ScheduleMatrix({
  schedules,
  timeSlots,
  days = DEFAULT_DAYS,
  isAdmin = false,
  onDelete,
  emptyLabel = "No class scheduled",
}: ScheduleMatrixProps) {
  const findStartingAt = (day: string, time: string) =>
    schedules.find(
      (row) => row.day_of_week === day && row.start_time.slice(0, 5) === time,
    );

  const findSpanning = (day: string, time: string) =>
    schedules.find((row) => {
      if (row.day_of_week !== day) return false;
      const start = row.start_time.slice(0, 5);
      const end = row.end_time.slice(0, 5);
      return start < time && end > time;
    });

  return (
    <div className="overflow-x-auto border-4 border-foreground bg-card press-shadow-heavy">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b-4 border-foreground bg-secondary font-teletype text-xs tracking-wider uppercase sm:text-sm">
            <th
              className="w-28 border-r-2 border-foreground px-3 py-2.5 text-center font-bold sm:w-32"
              scope="col"
            >
              Period / Hour
            </th>
            {days.map((day) => (
              <th
                key={day.value}
                className="border-r-2 border-foreground px-3 py-2.5 text-center font-bold last:border-r-0"
                scope="col"
              >
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y-2 divide-foreground text-xs">
          {timeSlots.map((time, index) => {
            const nextHour = `${String(
              parseInt(time.slice(0, 2), 10) + 1,
            ).padStart(2, "0")}:00`;
            const isRecess = time === "12:00";

            if (isRecess) {
              return (
                <tr key={time} className="border-b border-foreground">
                  <td className="border-r-2 border-foreground bg-secondary px-2 py-2 text-center font-teletype font-bold text-foreground">
                    12:00 – 13:00
                    <span className="block text-[9px] font-normal text-muted-foreground">
                      RECESS
                    </span>
                  </td>
                  <td
                    colSpan={days.length}
                    className="bg-secondary/40 px-3 py-2 text-center font-press-serif text-xs italic text-muted-foreground"
                  >
                    Noon recess — no lecture or laboratory periods are scheduled.
                  </td>
                </tr>
              );
            }

            return (
              <tr key={time} className="border-b border-foreground">
                <td className="w-28 border-r-2 border-foreground bg-secondary/80 px-2 py-2 text-center font-teletype font-bold text-foreground sm:w-32">
                  {time} – {nextHour}
                  <span className="block text-[10px] font-normal text-muted-foreground">
                    PERIOD {index + 1}
                  </span>
                </td>
                {days.map((day) => {
                  const matched = findStartingAt(day.value, time);
                  if (matched) {
                    return (
                      <td key={day.value} className="align-top">
                        <ScheduleCell
                          schedule={matched}
                          isOverride={matched.isRetake}
                          onDelete={
                            isAdmin && onDelete
                              ? () => onDelete(matched)
                              : undefined
                          }
                        />
                      </td>
                    );
                  }

                  const spanning = findSpanning(day.value, time);
                  if (spanning) {
                    return (
                      <td
                        key={day.value}
                        className="border-r-2 border-foreground/20 bg-primary/5 px-2 py-2 text-center align-middle font-teletype text-[10px] text-primary last:border-r-0"
                      >
                        <span className="block font-bold uppercase tracking-wider">
                          ↳ {spanning.subjects?.code ?? "Class"} continues
                        </span>
                        <span className="text-[9px] text-muted-foreground">
                          {spanning.start_time.slice(0, 5)}–
                          {spanning.end_time.slice(0, 5)}
                        </span>
                      </td>
                    );
                  }

                  return (
                    <td
                      key={day.value}
                      className="border-r-2 border-foreground/20 align-top last:border-r-0"
                    >
                      <div className="flex h-full min-h-14 items-center justify-center bg-secondary/20 px-2 py-2 text-center font-teletype text-[10px] italic text-muted-foreground">
                        {emptyLabel}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
