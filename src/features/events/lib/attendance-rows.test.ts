import { describe, expect, it } from "vitest";

import type { DeskCheckin } from "../types";
import { attendanceCsv, filterByQuery, rowProgram, rowProgramNote } from "./attendance-rows";

const inside = {
  id: "1",
  event_id: "e",
  check_in: "2026-01-01T01:00:00Z",
  check_out: null,
  student_id: "s1",
  created_at: "",
  student: { first_name: "Ana", last_name: 'Cruz "AJ"', student_id: "CIT-1", course_code: "BSIT", major_name: "Web" },
} as unknown as DeskCheckin;

const left = { ...inside, id: "2", check_out: "2026-01-01T03:00:00Z", student: null } as DeskCheckin;

describe("attendance rows", () => {
  it("labels checked-out rows with the caller's wording", () => {
    expect(attendanceCsv([left], "Checked out").split("\n")[1]).toMatch(/"Checked out"$/);
    expect(attendanceCsv([left], "Out").split("\n")[1]).toMatch(/"Out"$/);
    expect(attendanceCsv([inside], "Out").split("\n")[1]).toMatch(/"Inside"$/);
  });

  it("escapes quotes and marks unknown cards", () => {
    const [, ana, unknown] = attendanceCsv([inside, left], "Out").split("\n");
    expect(ana).toContain('"Ana Cruz ""AJ"""');
    expect(unknown).toContain('"Unknown card","Unregistered"');
  });

  it("filters by name, id or program and derives program text", () => {
    expect(filterByQuery([inside, left], "  bsit ")).toEqual([inside]);
    expect(filterByQuery([inside, left], "")).toHaveLength(2);
    expect(rowProgram(left)).toBe("—");
    expect(rowProgramNote(inside)).toBe("Major in Web");
  });
});
