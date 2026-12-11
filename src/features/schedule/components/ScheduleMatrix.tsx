"use client";

import { DAYS_OF_WEEK, type ClassSchedule } from "../types";
import ScheduleCell from "./ScheduleCell";

interface ScheduleMatrixProps {
  schedules: ClassSchedule[];
  /** Hourly row labels in "HH:MM" form. */
  timeSlots: string[];
  /** Day columns to render. Defaults to Mon–Sat. */
  days?: Array<{ value: string; label: string }>;
  isAdmin?: boolean;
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

/** Parse "HH:MM" to total minutes. */
function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** The midday recess is a full-width band, never a schedulable column row. */
const RECESS_TIME = "12:00";

interface SlotRange {
  /** Row index the cell starts on. */
  start: number;
  /** How many hour rows the cell spans (always ≥ 1). */
  span: number;
}

/**
 * Map a schedule onto row indices. Classes that start or end off the hour are
 * snapped to the containing rows, and a span never crosses the recess band
 * (a `rowSpan` cannot skip the full-width `<tr>`).
 */
function rangeFor(row: ClassSchedule, slots: number[], recessIndex: number): SlotRange {
  const start = toMinutes(row.start_time.slice(0, 5));
  const end = toMinutes(row.end_time.slice(0, 5));

  let startIndex = -1;
  for (let i = 0; i < slots.length; i += 1) {
    if (i === recessIndex) continue;
    if (slots[i] <= start) startIndex = i;
  }
  // Started inside the recess: show it on the first row after the break.
  if (startIndex < 0) startIndex = recessIndex >= 0 ? recessIndex + 1 : 0;

  let span = 0;
  for (let i = startIndex; i < slots.length; i += 1) {
    if (i === recessIndex) break;
    if (slots[i] >= end) break;
    span += 1;
  }

  return { start: startIndex, span: Math.max(span, 1) };
}

export default function ScheduleMatrix({
  schedules,
  timeSlots,
  days = DEFAULT_DAYS,
  isAdmin = false,
  onDelete,
  emptyLabel = "No class",
}: ScheduleMatrixProps) {
  const slots = timeSlots.map(toMinutes);
  const recessIndex = timeSlots.indexOf(RECESS_TIME);

  /** Row → day → the schedule whose merged cell covers that row. */
  const occupancy = new Map<string, ClassSchedule>();
  const conflictsByKey = new Map<string, ClassSchedule[]>();
  const ranges = new Map<ClassSchedule, SlotRange>();

  for (const row of schedules) {
    const range = rangeFor(row, slots, recessIndex);
    ranges.set(row, range);
    for (let i = range.start; i < range.start + range.span; i += 1) {
      const key = cellKey(row.day_of_week, i);
      if (!occupancy.has(key)) {
        occupancy.set(key, row);
      } else {
        const existing = occupancy.get(key)!;
        if (existing.id !== row.id) {
          const list = conflictsByKey.get(key) ?? [];
          if (!list.some((s) => s.id === row.id)) {
            list.push(row);
            conflictsByKey.set(key, list);
          }
        }
      }
    }
  }

  return (
    <div className="overflow-x-auto border-4 border-foreground bg-card press-shadow-heavy">
      <table className="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-24 sm:w-28" />
          {days.map((day) => (
            <col key={day.value} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b-4 border-foreground bg-secondary font-teletype text-[11px] tracking-label-wider uppercase sm:text-xs">
            <th
              className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold"
              scope="col"
            >
              PERIOD
            </th>
            {days.map((day) => (
              <th
                key={day.value}
                className="border-r-2 border-foreground px-2 py-2.5 text-center font-bold last:border-r-0"
                scope="col"
              >
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-xs">
          {timeSlots.map((time, index) => {
            const nextHour = `${String(
              parseInt(time.slice(0, 2), 10) + 1,
            ).padStart(2, "0")}:00`;
            const isRecess = time === RECESS_TIME;

            if (isRecess) {
              return (
                <tr
                  key={time}
                  className="border-y-2 border-foreground bg-foreground text-background"
                >
                  <td className="border-r-2 border-background/25 px-2 py-1 text-center font-teletype text-[9px] font-bold text-background">
                    12:00
                    <span className="block text-[8px] font-normal text-background/60">
                      RECESS
                    </span>
                  </td>
                  <td
                    colSpan={days.length}
                    className="px-4 py-1.5 text-center font-grotesque text-[10px] tracking-label-wider uppercase text-background sm:text-[11px]"
                  >
                    ✦ Midday recess &amp; central commons dining • no lecture or
                    laboratory periods ✦
                  </td>
                </tr>
              );
            }

            const periodNumber =
              index + 1 - (recessIndex >= 0 && index > recessIndex ? 1 : 0);

            return (
              <tr
                key={time}
                className="border-b-2 border-foreground/20 transition-colors last:border-b-2 last:border-foreground/20"
              >
                <td className="h-24 border-r-2 border-foreground bg-secondary/60 px-2 py-1.5 text-center align-middle font-teletype">
                  <span className="block text-[11px] leading-tight font-bold text-foreground">
                    {time}–{nextHour}
                  </span>
                  <span className="block text-[8.5px] leading-tight font-semibold tracking-wider text-muted-foreground uppercase mt-0.5">
                    PERIOD {periodNumber}
                  </span>
                </td>

                {days.map((day) => {
                  const key = cellKey(day.value, index);
                  const owner = occupancy.get(key);

                  // Covered by the merged cell rendered on an earlier row.
                  if (owner && ranges.get(owner)?.start !== index) {
                    return null;
                  }

                  if (owner) {
                    const span = Math.max(ranges.get(owner)?.span ?? 1, 1);
                    const isLab = owner.subject_type === "laboratory";

                    return (
                      <td
                        key={key}
                        rowSpan={span}
                        className={
                          "relative border-r-2 border-foreground/40 border-l-4 p-0 align-top last:border-r-0 " +
                          (isLab
                            ? "border-l-primary bg-slot-lab"
                            : "border-l-foreground/30 bg-slot-lecture")
                        }
                      >
                        <ScheduleCell
                          schedule={owner}
                          conflicts={conflictsByKey.get(key) ?? []}
                          span={span}
                          isOverride={owner.isRetake}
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

                  return (
                    <td
                      key={key}
                      className="border-r-2 border-foreground/20 align-middle last:border-r-0"
                    >
                      <div className="flex h-full min-h-24 items-center justify-center px-2 py-1">
                        <span className="font-teletype text-[9px] tracking-wider uppercase text-muted-foreground/50">
                          — {emptyLabel} —
                        </span>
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
