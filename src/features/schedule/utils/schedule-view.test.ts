import { describe, expect, it } from "vitest";
import type {
  ClassSchedule,
  ClassSection,
  ScheduleUserInfo,
} from "../types";
import {
  DEFAULT_TIME_SLOTS,
  computeTimeSlots,
  deriveScheduleView,
  formatCohortCode,
  formatSection,
  getCohortFilterOptions,
  getDefaultScheduleScope,
  schedulesOverlapInMinutes,
  segmentsForSchedule,
  summarizeDailyHours,
  summarizeFacultyLoad,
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

describe("dynamic time slots, minute overlaps, and cross-recess spans", () => {
  it("defaults to 08:00-17:00 (08:00 through 16:00 rows) without 7-8 or 5-6", () => {
    const slots = computeTimeSlots([
      schedule("mid", { start_time: "09:00", end_time: "10:00" }),
    ]);

    expect(slots[0]).toBe("08:00");
    expect(slots[slots.length - 1]).toBe("16:00");
    expect(slots).not.toContain("07:00");
    expect(slots).not.toContain("17:00");
  });

  it("expands baseline slots for early morning and evening classes", () => {
    const slots = computeTimeSlots([
      schedule("early", { start_time: "06:00", end_time: "07:00" }),
      schedule("late", { start_time: "18:00", end_time: "20:00" }),
    ]);

    expect(slots[0]).toBe("06:00");
    expect(slots[slots.length - 1]).toBe("19:00");
    expect(slots).toContain("12:00");
  });

  it("uses 30-minute rows when half-hour classes are present without duplicating recess", () => {
    const slotA = schedule("a", { start_time: "08:00", end_time: "09:30" });
    const slotB = schedule("b", { start_time: "09:30", end_time: "11:00" });
    const slots = computeTimeSlots([slotA, slotB]);

    expect(slots).toContain("08:30");
    expect(slots).toContain("09:30");
    expect(slots).toContain("12:00");
    expect(slots).not.toContain("12:30");
    expect(schedulesOverlapInMinutes(slotA, slotB)).toBe(false);

    const [segA] = segmentsForSchedule(slotA, slots);
    const [segB] = segmentsForSchedule(slotB, slots);
    expect(segA.startIndex + segA.span).toBe(segB.startIndex);
  });

  it("detects true minute-level overlaps on the same day only", () => {
    const base = schedule("base", { start_time: "08:00", end_time: "10:00" });
    const overlapping = schedule("over", { start_time: "09:30", end_time: "11:00" });
    const otherDay = schedule("other", {
      day_of_week: "TUE",
      start_time: "09:30",
      end_time: "11:00",
    });

    expect(schedulesOverlapInMinutes(base, overlapping)).toBe(true);
    expect(schedulesOverlapInMinutes(base, otherDay)).toBe(false);
  });

  it("splits schedules spanning across 12:00-13:00 recess into morning and afternoon segments", () => {
    const spanning = schedule("span", { start_time: "11:00", end_time: "14:00" });
    const segments = segmentsForSchedule(spanning, DEFAULT_TIME_SLOTS);

    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({
      startIndex: DEFAULT_TIME_SLOTS.indexOf("11:00"),
      span: 1,
      isContinuation: false,
    });
    expect(segments[1]).toMatchObject({
      startIndex: DEFAULT_TIME_SLOTS.indexOf("13:00"),
      span: 1,
      isContinuation: true,
    });
  });

  it("cascades cohort filter options and builds 1-click section options", () => {
    const sections = [
      section("s1", "m1", { course_id: "c1", year_level: "1st Year", section: "A" }),
      section("s2", null, { course_id: "c2", year_level: "3rd Year", section: "B" }),
    ];
    const courses = [
      { id: "c1", code: "BSIT", name: "Info Tech" },
      { id: "c2", code: "BSME", name: "Mech Eng" },
    ];
    const majors = [{ id: "m1", code: "NET", name: "Networking" }];

    const filtered = getCohortFilterOptions(sections, courses, majors, {
      studentCourseId: "c2",
      studentMajorId: "",
      studentYearLevel: "3rd Year",
    });

    expect(filtered.hasMajorsForCourse).toBe(false);
    expect(filtered.yearOptions).toEqual([{ value: "3rd Year", label: "3rd Year" }]);
    expect(filtered.sectionOptions).toEqual([{ value: "B", label: "Sec B" }]);
    expect(filtered.quickSectionOptions).toHaveLength(2);
    expect(filtered.quickSectionOptions[0]?.label).toBe("NET-1A");
    expect(filtered.quickSectionOptions[1]?.label).toBe("BSME-3B");
  });

  it("formats cohort codes compactly using major + year + section (e.g. MT-2A)", () => {
    expect(
      formatCohortCode({
        courseCode: "BSIT",
        majorCode: "MT",
        yearLevel: "2nd Year",
        section: "A",
      }),
    ).toBe("MT-2A");

    expect(
      formatSection(
        section("s-mt", "m-mt", {
          year_level: "2nd Year",
          section: "A",
          courses: { id: "c1", code: "BSIT", name: "Industrial Tech" },
          majors: { id: "m-mt", code: "MT", name: "Mechanical Tech" },
        }),
      ),
    ).toBe("MT-2A");

    expect(
      formatCohortCode({
        courseCode: "BSIT",
        majorCode: null,
        yearLevel: "3rd Year",
        section: "B",
      }),
    ).toBe("BSIT-3B");
  });
});

describe("daily cadence and faculty load summaries", () => {
  it("computes hours per day, busiest day, span, and free days", () => {
    const slots = [
      schedule("m1", { day_of_week: "MON", start_time: "08:00", end_time: "09:30" }),
      schedule("w1", { day_of_week: "WED", start_time: "10:00", end_time: "12:00" }),
      schedule("w2", { day_of_week: "WED", start_time: "13:00", end_time: "14:00" }),
    ];

    const cadence = summarizeDailyHours(slots);
    expect(cadence.busiestDay?.day).toBe("WED");
    expect(cadence.busiestDay?.hours).toBe(3);
    expect(cadence.earliestStart).toBe("08:00");
    expect(cadence.latestEnd).toBe("14:00");
    expect(cadence.freeDays).toBe(4);
  });

  it("groups handled class sections and advised cohorts for faculty", () => {
    const secA = section("sec-a", "m-mt", {
      year_level: "2nd Year",
      section: "A",
      adviser_id: "faculty-1",
      student_count: 34,
      majors: { id: "m-mt", code: "MT", name: "Mechanical Tech" },
    });
    const secB = section("sec-b", "m-et", {
      year_level: "1st Year",
      section: "B",
      adviser_id: "faculty-2",
      student_count: 28,
      majors: { id: "m-et", code: "ET", name: "Electrical Tech" },
    });

    const slots = [
      schedule("s1", {
        class_section_id: "sec-a",
        subject_id: "subj-1",
        start_time: "08:00",
        end_time: "10:00",
      }),
      schedule("s2", {
        class_section_id: "sec-b",
        subject_id: "subj-2",
        day_of_week: "TUE",
        start_time: "09:00",
        end_time: "10:30",
      }),
    ];

    const facultyLoad = summarizeFacultyLoad(slots, [secA, secB], "faculty-1");
    expect(facultyLoad.handledClasses).toHaveLength(2);
    expect(facultyLoad.handledClasses.map((c) => c.label)).toEqual(["ET-1B", "MT-2A"]);
    expect(facultyLoad.advisedSections).toEqual([secA]);
    expect(facultyLoad.totalStudentsReached).toBe(62);
  });
});
