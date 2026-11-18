"use client";

import { cn } from "@/lib/utils";
import type { ClassSchedule } from "../types";

interface ScheduleCellProps {
  schedule: ClassSchedule | null;
  /** If true, this cell is a student exception (sit-in / added subject). */
  isOverride?: boolean;
  /** Renders a remove control for admins. */
  onDelete?: () => void;
}

export default function ScheduleCell({
  schedule,
  isOverride = false,
  onDelete,
}: ScheduleCellProps) {
  if (!schedule) {
    return (
      <div className="flex h-full min-h-14 items-center justify-center border-r-2 border-foreground/20 bg-secondary/30 p-2">
        <span className="font-teletype text-[10px] italic text-muted-foreground">
          —
        </span>
      </div>
    );
  }

  const isException = isOverride || schedule.isRetake;
  const startHour = schedule.start_time.slice(0, 5);
  const endHour = schedule.end_time.slice(0, 5);
  const teacher = schedule.personnel
    ? `${schedule.personnel.first_name} ${schedule.personnel.last_name}`
    : "Unassigned";

  return (
    <div
      className={cn(
        "relative flex h-full min-h-14 flex-col gap-0.5 border-r-2 border-foreground/20 border-l-4 p-2 align-top",
        isException
          ? "border-l-primary bg-primary/5"
          : "border-l-foreground bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-1 font-teletype text-[9px] font-bold uppercase">
        <span className={cn(isException ? "text-primary" : "text-foreground")}>
          {schedule.subjects?.code ?? "—"}
        </span>
        <span
          className={cn(
            "border px-1 text-[8px] tracking-wider",
            isException
              ? "border-primary bg-primary/10 text-primary"
              : "border-foreground/40 bg-secondary text-foreground",
          )}
        >
          {isException ? "SIT-IN" : "CORE"}
        </span>
      </div>

      <div className="font-grotesque text-sm leading-tight font-bold text-foreground">
        {schedule.subjects?.name ?? "Untitled subject"}
      </div>

      <div className="font-press-serif text-[11px] italic text-muted-foreground">
        {teacher}
      </div>

      <div className="mt-auto flex items-center justify-between gap-1 border-t border-foreground/20 pt-1 font-teletype text-[9px] text-muted-foreground">
        <span className="truncate">{schedule.room ?? "Room TBD"}</span>
        <span className="shrink-0 font-bold text-foreground">
          {startHour}–{endHour}
        </span>
      </div>

      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          title="Remove this schedule slot"
          className="absolute top-0.5 right-0.5 border border-destructive/40 bg-card px-1 font-teletype text-[9px] font-bold text-destructive opacity-40 transition-opacity hover:opacity-100"
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
