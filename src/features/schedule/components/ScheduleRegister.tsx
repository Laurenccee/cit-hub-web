"use client";

import { cn } from "@/lib/utils";
import type { ClassSchedule } from "../types";

const DAY_SEQUENCE = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const DAY_LABEL: Record<string, string> = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
  SUN: "Sunday",
};

function dayName(day: string) {
  return DAY_LABEL[day] ?? day;
}

function shortTime(value: string) {
  return value.slice(0, 5);
}

function classLabel(row: ClassSchedule) {
  const course = row.courses?.code ?? "CLASS";
  const major = row.majors?.code ? ` ${row.majors.code}` : "";
  return `${course}${major} · ${row.year_level} Sec ${row.section}`;
}

function teacherName(row: ClassSchedule) {
  return row.personnel
    ? `${row.personnel.first_name} ${row.personnel.last_name}`
    : "Unassigned";
}

function sortRows(a: ClassSchedule, b: ClassSchedule) {
  const dayDelta =
    DAY_SEQUENCE.indexOf(a.day_of_week) - DAY_SEQUENCE.indexOf(b.day_of_week);
  if (dayDelta !== 0) return dayDelta;
  return a.start_time.localeCompare(b.start_time);
}

interface ScheduleRegisterProps {
  schedules: ClassSchedule[];
  isAdmin?: boolean;
  onDelete?: (schedule: ClassSchedule) => void;
}

export default function ScheduleRegister({
  schedules,
  isAdmin = false,
  onDelete,
}: ScheduleRegisterProps) {
  const rows = [...schedules].sort(sortRows);

  return (
    <div className="overflow-hidden border-2 border-foreground bg-card press-shadow-heavy">
      {/* Phones: one docket card per class block. */}
      <div className="divide-y-2 divide-foreground sm:hidden">
        {rows.map((row) => {
          const start = shortTime(row.start_time);
          const end = shortTime(row.end_time);

          return (
            <article key={row.id} className="space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className="bg-foreground px-1.5 py-0.5 font-teletype text-2xs font-bold tracking-wider text-background uppercase">
                    {row.day_of_week}
                  </span>
                  <strong className="font-teletype text-xs text-foreground">
                    {start}–{end}
                  </strong>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {row.isRetake ? (
                    <span className="border border-primary bg-primary/10 px-1 font-teletype text-[8px] font-bold tracking-wider text-primary uppercase">
                      Sit-in
                    </span>
                  ) : null}
                  {isAdmin && onDelete ? (
                    <RemoveButton onClick={() => onDelete(row)} />
                  ) : null}
                </div>
              </div>

              <div className="min-w-0">
                <strong className="block font-teletype text-xs text-primary">
                  {row.subjects?.code ?? "—"}
                </strong>
                <span className="block font-grotesque text-sm leading-tight font-bold text-foreground uppercase">
                  {row.subjects?.name ?? "Untitled subject"}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-foreground/20 pt-2 font-teletype text-2xs">
                <div className="min-w-0">
                  <dt className="text-muted-foreground uppercase">Teacher</dt>
                  <dd className="truncate text-foreground">{teacherName(row)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground uppercase">Room</dt>
                  <dd className="truncate text-foreground">
                    {row.room ?? "Room TBD"}
                  </dd>
                </div>
                <div className="col-span-2 min-w-0">
                  <dt className="text-muted-foreground uppercase">Class</dt>
                  <dd className="truncate text-foreground">{classLabel(row)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      {/* Tablets and up: the register, one row per class block. */}
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <thead>
          <tr className="border-b-2 border-foreground bg-secondary font-teletype text-2xs font-bold tracking-widest uppercase">
            <th className="w-[10%] border-r border-foreground/40 px-2 py-2" scope="col">
              Day
            </th>
            <th className="w-[9%] border-r border-foreground/40 px-2 py-2" scope="col">
              Start
            </th>
            <th className="w-[9%] border-r border-foreground/40 px-2 py-2" scope="col">
              End
            </th>
            <th className="w-[32%] border-r border-foreground/40 px-2 py-2" scope="col">
              Subject
            </th>
            <th className="w-[19%] border-r border-foreground/40 px-2 py-2" scope="col">
              Teacher
            </th>
            <th className="w-[13%] border-r border-foreground/40 px-2 py-2" scope="col">
              Room
            </th>
            <th className="w-[8%] px-2 py-2 text-center" scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-foreground/30">
          {rows.map((row) => (
            <tr key={row.id} className="align-middle hover:bg-secondary/40">
              <td className="border-r border-foreground/30 px-2 py-2">
                <span className="block font-teletype text-xs font-bold text-foreground">
                  {row.day_of_week}
                </span>
                <span className="block truncate font-teletype text-[9px] text-muted-foreground uppercase">
                  {dayName(row.day_of_week)}
                </span>
              </td>

              <td className="border-r border-foreground/30 px-2 py-2 font-teletype text-2xs font-bold text-foreground">
                {shortTime(row.start_time)}
              </td>

              <td className="border-r border-foreground/30 px-2 py-2 font-teletype text-2xs font-bold text-foreground">
                {shortTime(row.end_time)}
              </td>

              <td className="border-r border-foreground/30 px-2 py-2">
                <span className="flex min-w-0 items-baseline gap-1.5">
                  <strong className="shrink-0 font-teletype text-xs text-primary">
                    {row.subjects?.code ?? "—"}
                  </strong>
                  {row.isRetake ? (
                    <span className="shrink-0 border border-primary bg-primary/10 px-1 font-teletype text-[8px] font-bold tracking-wider text-primary uppercase">
                      Sit-in
                    </span>
                  ) : null}
                </span>
                <span className="block truncate font-press-serif text-2xs font-bold text-foreground">
                  {row.subjects?.name ?? "Untitled subject"}
                </span>
                <span className="block truncate font-teletype text-[9px] text-muted-foreground">
                  {classLabel(row)}
                </span>
              </td>

              <td className="truncate border-r border-foreground/30 px-2 py-2 font-teletype text-2xs text-foreground">
                {teacherName(row)}
              </td>

              <td className="truncate border-r border-foreground/30 px-2 py-2 font-teletype text-2xs text-foreground">
                {row.room ?? "TBD"}
              </td>

              <td className="px-1 py-2 text-center">
                {isAdmin && onDelete ? (
                  <RemoveButton onClick={() => onDelete(row)} />
                ) : (
                  <span className="font-teletype text-2xs text-muted-foreground">
                    —
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Remove this schedule slot"
      className={cn(
        "border border-destructive/40 px-1.5 py-0.5 font-teletype text-[9px] font-bold text-destructive uppercase",
        "transition-colors hover:border-destructive hover:bg-destructive/10",
      )}
    >
      Remove
    </button>
  );
}
