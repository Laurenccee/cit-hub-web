"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  subjectTypeShort,
  type ClassSchedule,
} from "../types";
import { formatCohortCode } from "../utils/schedule-view";

interface ScheduleCellProps {
  schedule: ClassSchedule | null;
  /** Any overlapping schedules detected at this slot. */
  conflicts?: ClassSchedule[];
  /** How many rows this slot spans. */
  span?: number;
  /** If true, this cell is a student exception (sit-in / added subject). */
  isOverride?: boolean;
  /** True for the afternoon segment of a class split across midday recess. */
  isContinuation?: boolean;
  /** Opens slot detail / inspection when clicked. */
  onSelect?: (schedule: ClassSchedule, conflicts: ClassSchedule[]) => void;
  /** Renders a remove control for admins. */
  onDelete?: (schedule: ClassSchedule) => void;
  /** When true, removes inner borders so the parent <td> can own all borders. */
  borderless?: boolean;
}

export default function ScheduleCell({
  schedule,
  conflicts = [],
  isOverride = false,
  isContinuation = false,
  onSelect,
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

  const isAdded = schedule.exceptionType === "added";
  const isException = isOverride || schedule.isRetake || isAdded;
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

  // Compact cohort badge (e.g. "MT-2A")
  const cohortLabel = schedule.section
    ? formatCohortCode({
      courseCode: schedule.courses?.code,
      majorCode: schedule.majors?.code,
      yearLevel: schedule.year_level,
      section: schedule.section,
    })
    : null;

  const badgeLabel = isAdded
    ? "ADDED"
    : isException
      ? "SIT-IN"
      : subjectTypeShort(subjectType);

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
        "group flex w-full flex-col justify-between overflow-hidden p-2 transition-colors hover:bg-card/90",
        borderless ? "absolute inset-0 min-h-0" : "relative h-full min-h-24",
        borderless ? "" : "border-r-2 border-foreground/20 border-l-4",
        leftRule,
        fill,
      )}
    >
      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(schedule, conflicts)}
          aria-label={`Inspect ${subjectCode} ${subjectName}, ${startHour} to ${endHour}`}
          className="absolute inset-0 z-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring print:hidden"
        />
      ) : null}

      {/* ── TOP: Subject Code & Status Badge ───────────────────────── */}
      <div className="pointer-events-none relative z-10 min-w-0">
        <div className="flex items-center justify-between gap-1 border-b border-foreground/10 ">
          <div className="flex min-w-0 items-center gap-1">
            <span
              className={cn(
                "truncate font-teletype text-2xs font-bold tracking-wider uppercase",
                isException || isLab ? "text-primary" : "text-muted-foreground",
              )}
              title={subjectCode}
            >
              {subjectCode}
            </span>
            {isContinuation ? (
              <span className="shrink-0 border border-foreground/30 bg-background/80 px-1 font-teletype text-2xs font-bold text-muted-foreground uppercase">
                CONT.
              </span>
            ) : null}
            {cohortLabel ? (
              <span
                className="truncate font-teletype text-2xs font-medium text-muted-foreground uppercase"
                title={cohortLabel}
              >
                ({cohortLabel})
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1 font-teletype">
            {hasConflict ? (
              <span
                className="border border-destructive bg-destructive px-1 py-0.5 text-2xs font-bold tracking-wider text-white uppercase"
                title={`${conflicts.length} overlapping slot(s)`}
              >
                OVERLAP
              </span>
            ) : null}

            <span
              className={cn(
                "border px-1.5 py-0.5 text-2xs leading-none font-bold tracking-wider uppercase",
                isException
                  ? "border-primary/50 bg-accent text-primary"
                  : isLab
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-foreground/30 bg-background text-foreground/80",
              )}
            >
              {badgeLabel}
            </span>

            {onDelete ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(schedule);
                }}
                title="Remove this slot"
                aria-label="Remove this slot"
                className="pointer-events-auto relative z-20 text-destructive hover:bg-destructive hover:text-white print:hidden"
              >
                ×
              </Button>
            ) : null}
          </div>
        </div>

        {/* ── MIDDLE: Subject Title & Instructor ───────────────────── */}
        <div className="min-w-0 pt-0.5">
          <h5
            className="truncate font-grotesque text-xs font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary"
            title={subjectName}
          >
            {subjectName}
          </h5>

          <p
            className="mt-0.5 truncate font-press-serif text-label italic text-muted-foreground transition-colors group-hover:text-foreground"
            title={teacher}
          >
            {teacher}
          </p>
        </div>

        {/* Overlap conflict list if any */}
        {hasConflict ? (
          <div className="border-l-2 border-destructive bg-destructive/10 px-1.5 py-0.5 font-teletype text-2xs text-destructive">
            <span className="font-bold">Overlap: </span>
            {conflicts.map((c) => c.subjects?.code ?? "Slot").join(", ")}
          </div>
        ) : null}
      </div>

      {/* ── BOTTOM: Room & Time Footer ────────────────────────────── */}
      <div className="pointer-events-none relative z-10 mt-auto flex items-center justify-between gap-1 border-t border-foreground/15 pt-1 font-teletype text-2xs leading-tight">
        <span
          className="truncate font-semibold tracking-tight text-foreground/80 uppercase"
          title={room}
        >
          <span className="font-normal text-muted-foreground">ROOM - </span>
          {cleanRoom}
        </span>
        <span className="shrink-0 border border-foreground/15 bg-background/80 px-1 py-0.5 font-bold tracking-tight text-foreground">
          {startHour}–{endHour}
        </span>
      </div>
    </article>
  );
}
