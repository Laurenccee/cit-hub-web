import { describe, expect, it } from "vitest";
import { reportParse } from "@/test/report-parse";
import {
  AppointTechForgeSchema,
  PromoteToPioneerSchema,
  RevokeSeatSchema,
  UpdateStudentSchema,
} from "./student";

/** The minimum a student record needs, before any seat placement. */
const validStudent = {
  studentId: "214290",
  firstName: "Revert",
  lastName: "Tejada",
  courseId: "3f4a2b1c-0000-4000-8000-000000000000",
  majorId: "",
  yearLevel: "1st Year",
  section: "A",
};

describe("UpdateStudentSchema", () => {
  it("accepts a record with no seat fields at all", () => {
    const payload = { ...validStudent, id: "student-1" };
    expect(reportParse(UpdateStudentSchema, payload)).toEqual({
      success: true,
      data: payload,
    });
  });

  it("accepts seat placement for both desks", () => {
    const payload = {
      ...validStudent,
      id: "student-1",
      pioneerSeatId: "seat-1",
      pioneerPosition: "Governor",
      pioneerYear: "2026–27",
      techForgeSeatId: "seat-2",
      techForgePosition: "Lead",
    };
    expect(reportParse(UpdateStudentSchema, payload)).toEqual({
      success: true,
      data: payload,
    });
  });

  it("makes the id mandatory, so setup and edit cannot share a payload by accident", () => {
    expect(reportParse(UpdateStudentSchema, validStudent)).toEqual({
      success: false,
      issues: [expect.stringMatching(/^id: /)],
    });
  });

  it("rejects a year level outside the database check constraint", () => {
    expect(
      reportParse(UpdateStudentSchema, {
        ...validStudent,
        id: "student-1",
        yearLevel: "5th Year",
      }),
    ).toEqual({
      success: false,
      issues: [expect.stringMatching(/^yearLevel: Please select a year level \[/)],
    });
  });

  it("rejects a malformed student ID", () => {
    expect(
      reportParse(UpdateStudentSchema, {
        ...validStudent,
        id: "student-1",
        studentId: "",
      }),
    ).toEqual({
      success: false,
      issues: [expect.stringMatching(/^studentId: Student ID is required \[/)],
    });
  });
});

describe("seat appointment payloads", () => {
  it("requires a seat for a Pioneer appointment", () => {
    expect(
      reportParse(PromoteToPioneerSchema, {
        id: "student-1",
        position: "",
        academicYear: "2026–27",
      }),
    ).toEqual({
      success: false,
      issues: [expect.stringMatching(/^position: Pick a seat \[/)],
    });
  });

  it("requires an academic year for a Pioneer appointment", () => {
    expect(
      reportParse(PromoteToPioneerSchema, {
        id: "student-1",
        position: "Governor",
        academicYear: "",
      }),
    ).toEqual({
      success: false,
      issues: [expect.stringMatching(/^academicYear: Pick an academic year \[/)],
    });
  });

  it("accepts a complete Pioneer appointment", () => {
    const payload = {
      id: "student-1",
      position: "Governor",
      academicYear: "2026–27",
    };
    expect(reportParse(PromoteToPioneerSchema, payload)).toEqual({
      success: true,
      data: payload,
    });
  });

  it("requires a seat but no year for a Tech Forge appointment", () => {
    expect(
      reportParse(AppointTechForgeSchema, { id: "student-1", position: "Lead" }),
    ).toEqual({
      success: true,
      data: { id: "student-1", position: "Lead" },
    });
    expect(
      reportParse(AppointTechForgeSchema, { id: "student-1", position: "" }),
    ).toEqual({
      success: false,
      issues: [expect.stringMatching(/^position: Pick a seat \[/)],
    });
  });

  it("refuses a revoke without a student", () => {
    expect(reportParse(RevokeSeatSchema, { id: "" })).toEqual({
      success: false,
      issues: [expect.stringMatching(/^id: Pick a student \[/)],
    });
    expect(reportParse(RevokeSeatSchema, { id: "student-1" })).toEqual({
      success: true,
      data: { id: "student-1" },
    });
  });
});
