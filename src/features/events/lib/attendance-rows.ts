import type { DeskCheckin } from "../types";

export function rowName(row: DeskCheckin) {
  return row.student
    ? `${row.student.first_name} ${row.student.last_name}`
    : "Unknown card";
}

export function rowInitials(row: DeskCheckin) {
  if (!row.student) return "?";
  return `${row.student.first_name.charAt(0)}${row.student.last_name.charAt(0)}`.toUpperCase();
}

export function rowProgram(row: DeskCheckin) {
  return (
    row.student?.course_code ??
    row.student?.course_name ??
    row.student?.major_name ??
    "—"
  );
}

/** Second line under the program code: the major, else the long course name. */
export function rowProgramNote(row: DeskCheckin) {
  const major = row.student?.major_name;
  if (major) return `Major in ${major}`;
  return row.student?.course_name ?? null;
}

export function formatTapTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** `query` must already be trimmed and lower-cased. */
function matchesQuery(row: DeskCheckin, query: string) {
  return [
    rowName(row),
    row.student?.student_id,
    row.student?.year_level,
    row.student?.course_code,
    row.student?.course_name,
    row.student?.major_code,
    row.student?.major_name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export function filterByQuery(rows: DeskCheckin[], search: string) {
  const query = search.trim().toLowerCase();
  return query ? rows.filter((row) => matchesQuery(row, query)) : rows;
}

/** `outLabel` is the State column text for rows that have scanned out. */
export function attendanceCsv(rows: DeskCheckin[], outLabel: string) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return [
    "Name,Student ID,Program,Check In,Check Out,State",
    ...rows.map((row) =>
      [
        escape(rowName(row)),
        escape(row.student?.student_id ?? "Unregistered"),
        escape(rowProgram(row)),
        escape(row.check_in ?? ""),
        escape(row.check_out ?? ""),
        escape(row.check_out ? outLabel : "Inside"),
      ].join(","),
    ),
  ].join("\n");
}
