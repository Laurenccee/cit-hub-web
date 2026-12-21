import type { StudentDirectoryExportRow } from "../types";

function escapeCsv(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function studentDirectoryToCsv(rows: StudentDirectoryExportRow[]) {
  const lines = [
    "Name,Student ID,Year Level,Degree Program,Major,RFID Credential",
    ...rows.map((row) =>
      [
        escapeCsv(`${row.firstName} ${row.lastName}`),
        escapeCsv(row.studentId),
        escapeCsv(row.yearLevel),
        escapeCsv(row.course),
        escapeCsv(row.major ?? ""),
        escapeCsv(
          row.rfidStatus === "linked" ? row.rfidUid ?? "Linked" : "Not Linked",
        ),
      ].join(","),
    ),
  ];
  return lines.join("\n");
}
