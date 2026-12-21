import { describe, expect, it } from "vitest";
import type {
  ClassSchedule,
  ClassSection,
  ScheduleUserInfo,
} from "../types";
import {
  deriveScheduleView,
  getDefaultScheduleScope,
  summarizeSchedule,
} from "./schedule-view";
import { scheduleDialogReducer } from "./schedule-dialog-state";

const section = (
  id: string,
  majorId: string | null,
  overrides: Partial<ClassSection> = {},
): ClassSection => ({
  id,
  course_id: "course-1",
  major_id: majorId,
  year_level: "1st Year",
  section: "A",
  academic_year: "2026-27",
  ...overrides,
});

const schedule = (
  id: string,
  overrides: Partial<ClassSchedule> = {},
): ClassSchedule => ({
  id,
  class_section_id: "section-1",
  subject_id: "subject-1",
  teacher_id: "faculty-1",
  day_of_week: "MON",
  start_time: "08:00",
  end_time: "09:00",
  subject_type: "lecture",
  academic_year: "2026-27",
  course_id: "course-1",
  major_id: null,
  year_level: "1st Year",
  section: "A",
  ...overrides,
});

describe("schedule view defaults and selection", () => {
  it.each([
    ["student", "personal"],
    ["faculty", "personal"],
    ["admin", "personal"],
    ["guest", "students"],
  ] as const)("defaults %s readers to the %s view", (role, expected) => {
    expect(getDefaultScheduleScope(role as ScheduleUserInfo["role"])).toBe(
      expected,
    );
  });

  it("keeps personal and faculty views scoped to their selected reader", () => {
    const personal = schedule("personal");
    const facultySchedule = schedule("faculty", {
      teacher_id: "faculty-2",
    });
    const filters = {
      selectedFacultyId: "faculty-2",
      studentCourseId: "",
      studentMajorId: "",
      studentYearLevel: "",
      studentSection: "",
    };

    expect(
      deriveScheduleView(
        { ...filters, scope: "personal" },
        [],
        [personal],
        [facultySchedule],
        true,
      ).displayedSchedules,
    ).toEqual([personal]);
    expect(
      deriveScheduleView(
        { ...filters, scope: "faculty" },
        [],
        [personal],
        [facultySchedule],
        true,
      ).displayedSchedules,
    ).toEqual([facultySchedule]);
  });

  it("requires a complete cohort and matches its major exactly", () => {
    const sections = [section("major-a", "major-a"), section("major-b", "major-b")];
    const majorASchedule = schedule("schedule-a", { major_id: "major-a" });
    const majorBSchedule = schedule("schedule-b", { major_id: "major-b" });
    const filters = {
      scope: "students" as const,
      selectedFacultyId: "",
      studentCourseId: "course-1",
      studentMajorId: "",
      studentYearLevel: "1st Year",
      studentSection: "A",
    };

    const awaitingMajor = deriveScheduleView(
      filters,
      sections,
      [],
      [majorASchedule, majorBSchedule],
      false,
    );
    expect(awaitingMajor.awaitingCohort).toBe(true);
    expect(awaitingMajor.displayedSchedules).toEqual([]);

    const selectedMajor = deriveScheduleView(
      { ...filters, studentMajorId: "major-a" },
      sections,
      [],
      [majorASchedule, majorBSchedule],
      false,
    );
    expect(selectedMajor.selectedSection).toEqual(sections[0]);
    expect(selectedMajor.displayedSchedules).toEqual([majorASchedule]);
  });

  it("does not require a major when the selected course has none", () => {
    const sectionWithoutMajor = section("section-1", null);
    const result = deriveScheduleView(
      {
        scope: "students",
        selectedFacultyId: "",
        studentCourseId: "course-1",
        studentMajorId: "",
        studentYearLevel: "1st Year",
        studentSection: "A",
      },
      [sectionWithoutMajor],
      [],
      [schedule("class")],
      false,
    );

    expect(result.awaitingCohort).toBe(false);
    expect(result.selectedSection).toEqual(sectionWithoutMajor);
    expect(result.displayedSchedules).toHaveLength(1);
  });
});

describe("schedule summary", () => {
  it("groups subjects and calculates credits, weekly hours, sections, and days", () => {
    const first = schedule("slot-1", {
      subject_id: "subject-a",
      class_section_id: "section-1",
      subjects: {
        id: "subject-a",
        code: "CIT 101",
        name: "Foundations",
        units: 3,
      },
    });
    const second = schedule("slot-2", {
      subject_id: "subject-a",
      class_section_id: "section-2",
      day_of_week: "TUE",
      start_time: "09:00",
      end_time: "10:30",
      subject_type: "laboratory",
      subjects: first.subjects,
    });
    const result = summarizeSchedule([first, second]);

    expect(result.subjectRows).toHaveLength(1);
    expect(result.totalCredits).toBe(3);
    expect(result.lectureHours).toBe(1);
    expect(result.labHours).toBe(1.5);
    expect(result.totalWeeklyHours).toBe(2.5);
    expect(result.facultyClassCount).toBe(2);
    expect(result.scheduledDays).toEqual(new Set(["MON", "TUE"]));
  });
});

describe("schedule dialog transitions", () => {
  it("opens the selected editor and ignores close events for another dialog", () => {
    const subject = {
      id: "subject-1",
      code: "CIT 101",
      name: "Foundations",
      units: 3,
    };
    const editingSubject = scheduleDialogReducer(null, {
      type: "open",
      dialog: { kind: "subject", subject },
    });

    expect(editingSubject).toEqual({ kind: "subject", subject });
    expect(
      scheduleDialogReducer(editingSubject, {
        type: "close",
        kind: "section",
      }),
    ).toEqual(editingSubject);
    expect(
      scheduleDialogReducer(editingSubject, {
        type: "close",
        kind: "subject",
      }),
    ).toBeNull();
  });

  it("replaces the current dialog when one flow opens its prerequisite", () => {
    const assignment = scheduleDialogReducer(null, {
      type: "open",
      dialog: { kind: "assignment", assignment: null },
    });
    const section = scheduleDialogReducer(assignment, {
      type: "open",
      dialog: { kind: "section", section: null },
    });

    expect(section).toEqual({ kind: "section", section: null });
  });

  it("closes the enrollment roster before opening a new enrollment", () => {
    const roster = scheduleDialogReducer(null, {
      type: "open",
      dialog: { kind: "roster" },
    });
    const closedRoster = scheduleDialogReducer(roster, {
      type: "close",
      kind: "roster",
    });
    const enrollment = scheduleDialogReducer(closedRoster, {
      type: "open",
      dialog: { kind: "enrollment", enrollment: null },
    });

    expect(closedRoster).toBeNull();
    expect(enrollment).toEqual({ kind: "enrollment", enrollment: null });
  });
});
