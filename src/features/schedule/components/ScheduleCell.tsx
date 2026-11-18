"use client";

import { cn } from "@/lib/utils";
import type { ClassSchedule } from "../types";

interface ScheduleCellProps {
  schedule: ClassSchedule | null;
  /** If true, this cell is a student override (irregular student subject). */
  isOverride?: boolean;
}

export default function ScheduleCell({
  schedule,
  isOverride = false,
}: ScheduleCellProps) {
  if (!schedule) {
    return (
      <div className="p-2 border-r-2 border-foreground bg-pulp text-center align-middle h-full">
        <span className="text-zinc-400 text-[10px] font-mono italic">
          —
        </span>
      </div>
    );
  }

  const isRequired = !isOverride;
  const badgeColor = isOverride
    ? "border-crimson text-crimson bg-crimson/10"
    : "border-primary text-primary bg-primary/10";

  const startHour = schedule.start_time.slice(0, 5);
  const endHour = schedule.end_time.slice(0, 5);

  return (
    <div
      className={cn(
        "p-2 border-r-2 border-foreground bg-card align-top relative border-l-4 h-full",
        isRequired ? "border-l-crimson" : "border-l-primary",
      )}
    >
      <div className="font-teletype text-[9px] flex items-center justify-between text-foreground font-bold uppercase mb-0.5">
        <span>{schedule.subjects?.code ?? "—"}</span>
        <span className={cn("px-1 text-[8px]", badgeColor)}>
          {isOverride ? "IRREGULAR" : "REQUIRED"}
        </span>
      </div>
      <div className="font-grotesque font-bold text-sm text-foreground leading-tight">
        {schedule.subjects?.name ?? "—"}
      </div>
      <div className="text-[11px] italic text-zinc-700 font-press-serif mt-0.5">
        {schedule.personnel
          ? `${schedule.personnel.first_name} ${schedule.personnel.last_name}`
          : "—"}
      </div>
      <div className="mt-2 text-[9px] font-teletype text-zinc-600 border-t border-zinc-300 pt-1 flex justify-between">
        <span>{schedule.room ?? "—"}</span>
        <span className="font-bold">{startHour}–{endHour}</span>
      </div>
    </div>
  );
}
