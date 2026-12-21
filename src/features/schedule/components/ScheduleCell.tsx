"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  subjectTypeShort,
  type ClassSchedule,
} from "../types";

interface ScheduleCellProps {
  schedule: ClassSchedule | null;
  /** Any overlapping schedules detected at this slot. */
  conflicts?: ClassSchedule[];
  /** How many hour rows this slot spans. */
  span?: number;
  /** If true, this cell is a student exception (sit-in / added subject). */
  isOverride?: boolean;
  /** Renders a remove control for admins. */
  onDelete?: (schedule: ClassSchedule) => void;
  /** When true, removes inner borders so the parent <td> can own all borders. */
  borderless?: boolean;
}

export default function ScheduleCell({
  schedule,
  conflicts = [],
  span = 1,
  isOverride = false,
  onDelete,
  borderless = false,
}: ScheduleCellProps) {
  if (!schedule) {
    return (
      <div className="flex h-full min-h-24 items-center justify-center p-2">
        <span className="font-teletype text-xs text-foreground/20">—</span>
      </div>
    );
  }

  const isException = isOverride || schedule.isRetake;
  const startHour = schedule.start_time.slice(0, 5);
  const endHour = schedule.end_time.slice(0, 5);
  const teacher = schedule.personnel
    ? `${schedule.personnel.first_name} ${schedule.personnel.last_name}`
    : "Unassigned";

  const subjectType = schedule.subject_type ?? "lecture";
  const isLab = subjectType === "laboratory";

  const subjectName = schedule.subjects?.name ?? "Untitled Subject";
  const subjectCode = schedule.subjects?.code ?? "—";
  const room = schedule.room?.trim() || "TBD";
  const cleanRoom = room.replace(/^Room\s*/i, "").replace(/^RM\s*/i, "");
  const hasConflict = conflicts.length > 0;

  // Cohort badge (e.g. "BSIT 3-A")
  const cohortLabel = schedule.section
    ? `${schedule.courses?.code ? `${schedule.courses.code} ` : ""}${schedule.year_level ? `${schedule.year_level}-` : ""}${schedule.section}`
    : null;

  const leftRule = isException
    ? "border-l-primary"
    : isLab
      ? "border-l-primary"
      : "border-l-foreground/50";

  const fill = isException
    ? "bg-accent/30"
    : isLab
      ? "bg-slot-lab"
      : "bg-slot-lecture";

  return (
    <article
      className={cn(
        "group flex h-full min-h-24 w-full flex-col justify-between p-2.5 transition-colors hover:bg-card/90",
        borderless ? "absolute inset-0" : "relative",
        borderless ? "" : "border-r-2 border-foreground/20 border-l-4",
        leftRule,
        fill,
      )}
    >
      {/* ── TOP: Subject Code & Status Badge ───────────────────────── */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1.5 border-b border-foreground/10 pb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={cn(
                "truncate font-teletype text-xs sm:text-[13px] font-bold uppercase tracking-tight",
                isException || isLab ? "text-primary" : "text-foreground",
              )}
              title={subjectCode}
            >
              {subjectCode}
            </span>
            {cohortLabel && span > 1 ? (
              <span className="hidden sm:inline-block truncate font-teletype text-3xs font-medium text-muted-foreground uppercase">
                ({cohortLabel})
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1 shrink-0 font-teletype">
            {hasConflict ? (
              <span
                className="border border-destructive bg-destructive px-1 py-0.5 text-4xs font-bold text-destructive-foreground tracking-wider uppercase"
                title={`${conflicts.length} overlapping slot(s)`}
              >
                OVERLAP
              </span>
            ) : null}

            <span
              className={cn(
                "border px-1.5 py-0.5 text-[8.5px] font-bold tracking-wider uppercase leading-none",
                isException
                  ? "border-primary/50 bg-accent text-primary"
                  : isLab
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-foreground/30 bg-background text-foreground/80",
              )}
            >
              {isException ? "SIT-IN" : subjectTypeShort(subjectType)}
            </span>

            {onDelete ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(schedule);
                }}
                title="Remove this slot"
                aria-label="Remove this slot"
                className="text-destructive hover:bg-destructive hover:text-white"
              >
                ×
              </Button>
            ) : null}
          </div>
        </div>

        {/* ── MIDDLE: Subject Title & Instructor ───────────────────── */}
        <div className="pt-0.5">
          <h5
            className={cn(
              "font-sans text-xs font-semibold text-foreground leading-snug break-words group-hover:text-primary transition-colors",
              span === 1 ? "line-clamp-2" : "line-clamp-3",
            )}
            title={subjectName}
          >
            {subjectName}
          </h5>

          <p
            className="mt-0.5 truncate font-sans text-label text-muted-foreground group-hover:text-foreground transition-colors"
            title={teacher}
          >
            {teacher}
          </p>
        </div>

        {/* Overlap conflict list if any */}
        {hasConflict ? (
          <div className="border-l-2 border-destructive bg-destructive/10 px-1.5 py-0.5 font-teletype text-4xs text-destructive">
            <span className="font-bold">⚠️ Overlap: </span>
            {conflicts.map((c) => c.subjects?.code ?? "Slot").join(", ")}
          </div>
        ) : null}
      </div>

      {/* ── BOTTOM: Room & Time Footer ────────────────────────────── */}
      <div className="mt-auto flex items-center justify-between gap-1 border-t border-foreground/15 pt-1.5 font-teletype text-2xs leading-tight">
        <span
          className="truncate font-semibold uppercase tracking-tight text-foreground/80"
          title={room}
        >
          <span className="text-muted-foreground mr-0.5 font-normal">RM</span>
          {cleanRoom}
        </span>
        <span className="shrink-0 font-bold tracking-tight text-foreground bg-background/80 px-1 py-0.5 border border-foreground/15">
          {startHour}–{endHour}
        </span>
      </div>
    </article>
  );
}
