"use client";

import { DAYS_OF_WEEK, type ClassSchedule } from "../types";
import {
  RECESS_TIME,
  formatMinutes,
  schedulesOverlapInMinutes,
  segmentsForSchedule,
  toMinutes,
  type MatrixSegment,
} from "../utils/schedule-view";
import ScheduleCell from "./ScheduleCell";

interface ScheduleMatrixProps {
  schedules: ClassSchedule[];
  /** Row labels in "HH:MM" form (60-minute or 30-minute increments). */
  timeSlots: string[];
  /** Day columns to render. Defaults to Mon–Sat. */
  days?: Array<{ value: string; label: string }>;
  isAdmin?: boolean;
  onSelectSlot?: (schedule: ClassSchedule, conflicts: ClassSchedule[]) => void;
  onCreateAtSlot?: (dayOfWeek: string, startTime: string, endTime: string) => void;
  onDelete?: (schedule: ClassSchedule) => void;
  emptyLabel?: string;
}

const DEFAULT_DAYS = DAYS_OF_WEEK.map((day) => ({
  value: day.value as string,
  label: day.label,
}));

/** Hour key like "MON:4" for tracking row occupancy. */
function cellKey(day: string, slotIndex: number): string {
  return `${day}:${slotIndex}`;
}

export default function ScheduleMatrix({
  schedules,
  timeSlots,
  days = DEFAULT_DAYS,
  isAdmin = false,
  onSelectSlot,
  onCreateAtSlot,
  onDelete,
  emptyLabel = "No class",
}: ScheduleMatrixProps) {
  const slotMinutes = timeSlots.map(toMinutes);
  const recessIndex = timeSlots.indexOf(RECESS_TIME);

  const stepMinutes =
    slotMinutes.length >= 2
      ? Math.min(
        60,
        ...slotMinutes
          .slice(1)
          .map((m, idx) => m - slotMinutes[idx])
          .filter((diff) => diff > 0 && diff <= 60),
      )
      : 60;
  const isHalfHourGrid = stepMinutes === 30;

  /** Row → day → the segment whose merged cell covers that row. */
  const occupancy = new Map<string, MatrixSegment>();
  const conflictsByScheduleId = new Map<string, ClassSchedule[]>();

  for (const row of schedules) {
    const segments = segmentsForSchedule(row, timeSlots);
    for (const segment of segments) {
      for (let i = segment.startIndex; i < segment.startIndex + segment.span; i += 1) {
        const key = cellKey(row.day_of_week, i);
        const existing = occupancy.get(key);
        if (!existing) {
          occupancy.set(key, segment);
        } else if (existing.schedule.id !== row.id) {
          // Only flag as an overlap if the two slots actually intersect in minutes,
          // or if a non-standard time forces them into the exact same table cell.
          if (schedulesOverlapInMinutes(existing.schedule, row) || !isHalfHourGrid) {
            const list = conflictsByScheduleId.get(existing.schedule.id) ?? [];
            if (!list.some((s) => s.id === row.id)) {
              list.push(row);
              conflictsByScheduleId.set(existing.schedule.id, list);
            }
          }
        }
      }
    }
  }

  return (
    <div className="overflow-x-auto border-4 border-foreground bg-card press-shadow-heavy print:border-2 print:border-black print:press-shadow-none">
      <table className="w-full min-w-[680px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-24 sm:w-28" />
          {days.map((day) => (
            <col key={day.value} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b-4 border-foreground bg-secondary font-teletype text-label tracking-label-wider uppercase sm:text-xs print:border-black">
            <th
              className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold print:border-black"
              scope="col"
            >
              PERIOD
            </th>
            {days.map((day) => (
              <th
                key={day.value}
                className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold last:border-r-0 print:border-black"
                scope="col"
              >
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-xs">
          {timeSlots.map((time, index) => {
            const startMin = slotMinutes[index];
            const isRecess = time === RECESS_TIME;

            if (isRecess) {
              return (
                <tr
                  key={time}
                  className="border-y-2 border-foreground bg-foreground text-background print:border-black print:bg-black/10 print:text-black"
                >
                  <td className="border-r-2 border-background/25 px-2 py-1.5 text-center font-teletype text-2xs font-bold text-background print:border-black print:text-black">
                    12:00–13:00
                    <span className="block text-2xs font-normal text-background/70 print:text-black/70">
                      RECESS
                    </span>
                  </td>
                  <td
                    colSpan={days.length}
                    className="px-4 py-1.5 text-center font-grotesque text-label tracking-label-wider text-background uppercase print:text-black"
                  >
                    ✦ Midday recess &amp; central commons dining • no lecture or
                    laboratory periods ✦
                  </td>
                </tr>
              );
            }

            const periodIndex =
              index - (recessIndex >= 0 && index > recessIndex ? 1 : 0);
            const endTimeLabel = formatMinutes(startMin + stepMinutes);
            const showPeriodHeader = !isHalfHourGrid || startMin % 60 === 0;
            const displayPeriodNumber = isHalfHourGrid
              ? Math.floor(periodIndex / 2) + 1
              : periodIndex + 1;

            return (
              <tr
                key={time}
                className="border-b-2 border-foreground/20 transition-colors last:border-b-2 last:border-foreground/20 print:border-black/30"
              >
                <td
                  className={
                    "border-r-2 border-foreground bg-secondary/60 px-2 py-1 text-center align-middle font-teletype print:border-black " +
                    (isHalfHourGrid ? "h-12" : "h-24")
                  }
                >
                  <span className="block text-label leading-tight font-bold text-foreground print:text-black">
                    {time}–{endTimeLabel}
                  </span>
                  {showPeriodHeader ? (
                    <span className="mt-0.5 block text-2xs leading-tight font-semibold tracking-wider text-muted-foreground uppercase print:text-black/70">
                      PERIOD {displayPeriodNumber}
                    </span>
                  ) : null}
                </td>

                {days.map((day) => {
                  const key = cellKey(day.value, index);
                  const ownerSegment = occupancy.get(key);

                  // Covered by the merged cell rendered on an earlier row.
                  if (ownerSegment && ownerSegment.startIndex !== index) {
                    return null;
                  }

                  if (ownerSegment) {
                    const { schedule: owner, span, isContinuation } = ownerSegment;
                    const isLab = owner.subject_type === "laboratory";
                    const isException =
                      Boolean(owner.isRetake) || Boolean(owner.exceptionType);
                    const cellConflicts =
                      conflictsByScheduleId.get(owner.id) ?? [];

                    return (
                      <td
                        key={key}
                        rowSpan={span}
                        className={
                          "relative border-r-2 border-foreground/40 border-l-4 p-0 align-top last:border-r-0 print:border-black/40 " +
                          (isException
                            ? "border-l-primary bg-accent/30"
                            : isLab
                              ? "border-l-primary bg-slot-lab"
                              : "border-l-foreground/40 bg-slot-lecture")
                        }
                      >
                        <ScheduleCell
                          schedule={owner}
                          conflicts={cellConflicts}
                          span={span}
                          isOverride={owner.isRetake}
                          isContinuation={isContinuation}
                          onSelect={onSelectSlot}
                          onDelete={
                            isAdmin && onDelete
                              ? (slot) => onDelete(slot)
                              : undefined
                          }
                          borderless
                        />
                      </td>
                    );
                  }

                  const addEndTime = formatMinutes(
                    Math.min(20 * 60, startMin + 60),
                  );

                  return (
                    <td
                      key={key}
                      className="border-r-2 border-foreground/20 align-middle last:border-r-0 print:border-black/20"
                    >
                      <div
                        className={
                          "flex h-full items-center justify-center px-2 py-1 " +
                          (isHalfHourGrid ? "min-h-12" : "min-h-24")
                        }
                      >
                        {isAdmin && onCreateAtSlot ? (
                          <button
                            type="button"
                            onClick={() =>
                              onCreateAtSlot(day.value, time, addEndTime)
                            }
                            className="group/empty flex h-full w-full items-center justify-center border border-dashed border-transparent px-2 py-1 font-teletype text-2xs tracking-wider text-muted-foreground/60 uppercase transition-colors hover:border-foreground/40 hover:bg-secondary/50 hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground print:hidden"
                            title={`Assign subject on ${day.label} at ${time}`}
                          >
                            <span className="group-hover/empty:hidden">
                              — {emptyLabel} —
                            </span>
                            <span className="hidden font-bold text-primary group-hover/empty:inline">
                              + Assign {time}
                            </span>
                          </button>
                        ) : (
                          <span className="font-teletype text-2xs tracking-wider text-muted-foreground/60 uppercase">
                            — {emptyLabel} —
                          </span>
                        )}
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
