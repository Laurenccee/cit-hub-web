"use client";

import { useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DayOfWeek } from "../types";

interface ScheduleHeaderProps {
  /** Current academic year label, e.g. "2026-27". */
  academicYear: string;
  /** Available academic years for the term switcher. */
  years: string[];
  onYearChange: (year: string) => void;
  /** Selected day filter, or "ALL" for all days. */
  selectedDay: DayOfWeek | "ALL";
  onDayChange: (day: DayOfWeek | "ALL") => void;
  /** Optional actions rendered to the right of the header. */
  actions?: ReactNode;
}

const DAY_FILTERS: { value: DayOfWeek | "ALL"; label: string }[] = [
  { value: "ALL", label: "ALL DAYS" },
  { value: "MON", label: "MON" },
  { value: "TUE", label: "TUE" },
  { value: "WED", label: "WED" },
  { value: "THU", label: "THU" },
  { value: "FRI", label: "FRI" },
];

export default function ScheduleHeader({
  academicYear,
  years,
  onYearChange,
  selectedDay,
  onDayChange,
  actions,
}: ScheduleHeaderProps) {
  const handleYearChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onYearChange(e.target.value);
    },
    [onYearChange],
  );

  return (
    <div className="flex flex-col gap-4 border-b-2 border-foreground pb-4">
      {/* Term selection row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3 font-teletype text-xs uppercase tracking-widest text-muted-foreground">
          <span>ACADEMIC YEAR</span>
          <select
            value={academicYear}
            onChange={handleYearChange}
            className="border-2 border-foreground bg-card p-2 font-teletype text-xs font-bold tracking-widest text-foreground focus:outline-none"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {actions}
        </div>
      </div>

      {/* Day filter row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-teletype">
        <span className="font-bold text-primary/80 uppercase tracking-widest">
          DAY FILTER:
        </span>
        <div className="flex gap-1 flex-wrap">
          {DAY_FILTERS.map((filter) => {
            const isSelected = selectedDay === filter.value;
            return (
              <Button
                key={filter.value}
                variant={isSelected ? "default" : "outline"}
                size="xs"
                onClick={() => onDayChange(filter.value)}
              >
                {filter.label}
              </Button>
            );
          })}
        </div>
      </div>

      <Separator className="my-2" />
    </div>
  );
}
