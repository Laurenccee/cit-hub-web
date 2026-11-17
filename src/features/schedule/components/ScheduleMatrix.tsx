"use client";

import { cn } from "@/lib/utils";
import { DAYS_OF_WEEK } from "../types";
import ScheduleCell from "./ScheduleCell";

interface ScheduleMatrixProps {
  /** All schedules grouped: keyed by (day_of_week, start_time). */
  schedules: ClassScheduleMap;
  /** Time periods as strings like "08:00", "09:00", etc. */
  timeSlots: string[];
  /** The day columns to render. Defaults to Mon–Fri. */
  days?: string[];
}

interface ClassScheduleMap {
  [key: string]: import("../types").ClassSchedule | null;
}

const DEFAULT_DAYS = DAYS_OF_WEEK.map((d) => d.value);

export default function ScheduleMatrix({
  schedules,
  timeSlots,
  days = DEFAULT_DAYS,
}: ScheduleMatrixProps) {
  return (
    <div className="overflow-x-auto border-4 border-foreground bg-card shadow-[6px_6px_0px_#111111]">
      <table className="w-full border-collapse text-left font-serif">
        <thead>
          <tr className="bg-[#E3E1D7] text-foreground border-b-4 border-foreground font-teletype tracking-wider text-xs sm:text-base uppercase text-center">
            <th
              className={cn(
                "py-2.5 px-3 border-r-2 border-foreground w-28 font-bold",
              )}
              scope="col"
            >
              HOURS / SLUG
            </th>
            {days.map((day) => (
              <th
                key={day}
                className="py-2.5 px-3 border-r-2 border-foreground w-[18%] font-bold"
                scope="col"
              >
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y-2 divide-foreground text-xs">
          {timeSlots.map((timeSlot, rowIndex) => {
            const startHour = timeSlot;
            const endHour = (
              parseInt(timeSlot.slice(0, 2), 10) + 1
            ).toString().padStart(2, "0") + timeSlot.slice(2);
            const periodLabel =
              rowIndex === 0
                ? "PERIOD I"
                : rowIndex === 1
                  ? "PERIOD II"
                  : rowIndex === 2
                    ? "PERIOD III"
                    : rowIndex === 3
                      ? "PERIOD IV"
                      : rowIndex === 4
                        ? "PERIOD V"
                        : rowIndex === 5
                          ? "PERIOD VI"
                          : rowIndex === 6
                            ? "PERIOD VII"
                            : `PERIOD ${rowIndex + 1}`;

            return (
              <tr key={timeSlot} className="border-b border-foreground">
                <td className="p-2 border-r-2 border-foreground font-teletype font-bold text-center bg-[#ECEAE0] text-zinc-800">
                  {startHour} – {endHour}
                  <span className="block text-[9px] text-zinc-500 font-normal">
                    {periodLabel}
                  </span>
                </td>
                {days.map((day) => {
                  const key = `${day}|${timeSlot}`;
                  return (
                    <td key={day}>
                      <ScheduleCell schedule={schedules[key]} />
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
