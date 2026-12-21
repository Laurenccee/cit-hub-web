import type {
  ClassSchedule,
  ClassSection,
  CourseOption,
  MajorOption,
  ScheduleUserInfo,
  Subject,
} from "../types";

export const DEFAULT_TIME_SLOTS: string[] = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

export const RECESS_TIME = "12:00";
const RECESS_START_MIN = 12 * 60;
const RECESS_END_MIN = 13 * 60;

export type ScheduleViewScope = "personal" | "students" | "faculty";

export interface ScheduleViewFilters {
  scope: ScheduleViewScope;
  selectedFacultyId: string;
  studentCourseId: string;
  studentMajorId: string;
  studentYearLevel: string;
  studentSection: string;
}

export interface ScheduleViewData {
  displayedSchedules: ClassSchedule[];
  matchingSections: ClassSection[];
  selectedSection: ClassSection | null;
  hasMajorsForCourse: boolean;
  cohortFilterActive: boolean;
  awaitingCohort: boolean;
  awaitingFaculty: boolean;
  awaitingPersonal: boolean;
}

export interface ScheduleSubjectRow {
  subject: Subject | null;
  slots: ClassSchedule[];
}

export interface ScheduleSummaryData {
  subjectRows: ScheduleSubjectRow[];
  totalCredits: number;
  lectureHours: number;
  labHours: number;
  totalWeeklyHours: number;
  facultyClassCount: number;
  scheduledDays: Set<string>;
}

export function getDefaultScheduleScope(
  role: ScheduleUserInfo["role"],
): ScheduleViewScope {
  return role === "guest" ? "students" : "personal";
}

export function formatCohortCode({
  courseCode,
  majorCode,
  yearLevel,
  section,
}: {
  courseCode?: string | null;
  majorCode?: string | null;
  yearLevel?: string | null;
  section?: string | null;
}): string {
  const prefix = (majorCode || courseCode || "").trim();
  const yearDigit = yearLevel?.match(/\d+/)?.[0] ?? yearLevel?.trim() ?? "";
  const sec = section?.trim() ?? "";
  const yearSection = `${yearDigit}${sec}`;
  if (prefix && yearSection) return `${prefix}-${yearSection}`;
  return prefix || yearSection || "CLASS";
}

export function formatSection(section: ClassSection): string {
  return formatCohortCode({
    courseCode: section.courses?.code,
    majorCode: section.majors?.code,
    yearLevel: section.year_level,
    section: section.section,
  });
}

export function deriveScheduleView(
  filters: ScheduleViewFilters,
  classSections: ClassSection[],
  personalSchedules: ClassSchedule[],
  allSchedules: ClassSchedule[],
  isAuthenticated: boolean,
): ScheduleViewData {
  const hasMajorsForCourse = classSections.some(
    (section) =>
      (!filters.studentCourseId ||
        section.course_id === filters.studentCourseId) &&
      Boolean(section.major_id),
  );
  const cohortFilterActive = Boolean(
    filters.studentCourseId &&
    (!hasMajorsForCourse || filters.studentMajorId) &&
    filters.studentYearLevel &&
    filters.studentSection,
  );
  const matchingSections =
    filters.scope === "students" && cohortFilterActive
      ? classSections.filter(
        (section) =>
          (filters.studentCourseId
            ? section.course_id === filters.studentCourseId
            : true) &&
          (filters.studentMajorId
            ? section.major_id === filters.studentMajorId
            : hasMajorsForCourse
              ? true
              : !section.major_id) &&
          (filters.studentYearLevel
            ? section.year_level === filters.studentYearLevel
            : true) &&
          (filters.studentSection
            ? section.section === filters.studentSection
            : true),
      )
      : [];

  let displayedSchedules: ClassSchedule[];
  if (filters.scope === "personal") {
    displayedSchedules = personalSchedules;
  } else if (filters.scope === "faculty") {
    displayedSchedules = filters.selectedFacultyId
      ? allSchedules.filter(
        (schedule) => schedule.teacher_id === filters.selectedFacultyId,
      )
      : [];
  } else {
    displayedSchedules = cohortFilterActive
      ? allSchedules.filter(
        (schedule) =>
          schedule.course_id === filters.studentCourseId &&
          (filters.studentMajorId
            ? schedule.major_id === filters.studentMajorId
            : hasMajorsForCourse
              ? true
              : !schedule.major_id) &&
          schedule.year_level === filters.studentYearLevel &&
          schedule.section === filters.studentSection,
      )
      : [];
  }

  return {
    displayedSchedules,
    matchingSections,
    selectedSection:
      matchingSections.length === 1 ? matchingSections[0] : null,
    hasMajorsForCourse,
    cohortFilterActive,
    awaitingCohort:
      filters.scope === "students" && !cohortFilterActive,
    awaitingFaculty:
      filters.scope === "faculty" && !filters.selectedFacultyId,
    awaitingPersonal:
      filters.scope === "personal" &&
      isAuthenticated &&
      personalSchedules.length === 0,
  };
}

export function summarizeSchedule(
  schedules: ClassSchedule[],
): ScheduleSummaryData {
  const subjectMap = new Map<string, ScheduleSubjectRow>();
  const classSectionIds = new Set<string>();
  const scheduledDays = new Set<string>();
  let lectureMinutes = 0;
  let labMinutes = 0;

  for (const schedule of schedules) {
    const row = subjectMap.get(schedule.subject_id) ?? {
      subject: schedule.subjects ?? null,
      slots: [],
    };
    row.slots.push(schedule);
    subjectMap.set(schedule.subject_id, row);

    classSectionIds.add(schedule.class_section_id);
    scheduledDays.add(schedule.day_of_week);

    const [startHour, startMinute] = schedule.start_time.split(":").map(Number);
    const [endHour, endMinute] = schedule.end_time.split(":").map(Number);
    const duration =
      endHour * 60 + endMinute - (startHour * 60 + startMinute);

    if (schedule.subject_type === "laboratory") {
      labMinutes += duration;
    } else {
      lectureMinutes += duration;
    }
  }

  const subjectRows = [...subjectMap.values()].sort((left, right) =>
    (left.subject?.code ?? "").localeCompare(right.subject?.code ?? ""),
  );
  const totalCredits = subjectRows.reduce(
    (sum, row) => sum + (row.subject?.units ?? 0),
    0,
  );
  const lectureHours = Number((lectureMinutes / 60).toFixed(1));
  const labHours = Number((labMinutes / 60).toFixed(1));

  return {
    subjectRows,
    totalCredits,
    lectureHours,
    labHours,
    totalWeeklyHours: Number(((lectureMinutes + labMinutes) / 60).toFixed(1)),
    facultyClassCount: classSectionIds.size,
    scheduledDays,
  };
}

export interface CohortFilterOption {
  value: string;
  label: string;
}

export interface CohortFilterOptions {
  courseOptions: CohortFilterOption[];
  majorOptions: CohortFilterOption[];
  yearOptions: CohortFilterOption[];
  sectionOptions: CohortFilterOption[];
  quickSectionOptions: CohortFilterOption[];
  hasMajorsForCourse: boolean;
}

/**
 * Derive cascading cohort options from the active Course → Major → Year selection,
 * plus a 1-click full-section list for direct jumps.
 */
export function getCohortFilterOptions(
  classSections: ClassSection[],
  courses: CourseOption[],
  majors: MajorOption[],
  selection: {
    studentCourseId: string;
    studentMajorId: string;
    studentYearLevel: string;
  },
): CohortFilterOptions {
  const seenCourses = new Set<string>();
  const courseOptions: CohortFilterOption[] = [];
  for (const section of classSections) {
    if (section.course_id && !seenCourses.has(section.course_id)) {
      seenCourses.add(section.course_id);
      const course = courses.find((option) => option.id === section.course_id);
      courseOptions.push({
        value: section.course_id,
        label: course ? `${course.code} — ${course.name}` : section.course_id,
      });
    }
  }

  const seenMajors = new Set<string>();
  const majorOptions: CohortFilterOption[] = [];
  for (const section of classSections) {
    if (selection.studentCourseId && section.course_id !== selection.studentCourseId) {
      continue;
    }
    if (section.major_id && !seenMajors.has(section.major_id)) {
      seenMajors.add(section.major_id);
      const major = majors.find((option) => option.id === section.major_id);
      majorOptions.push({
        value: section.major_id,
        label: major ? `${major.code} — ${major.name}` : section.major_id,
      });
    }
  }

  const seenYears = new Set<string>();
  const yearOptions: CohortFilterOption[] = [];
  for (const section of classSections) {
    if (selection.studentCourseId && section.course_id !== selection.studentCourseId) {
      continue;
    }
    if (selection.studentMajorId && section.major_id !== selection.studentMajorId) {
      continue;
    }
    if (section.year_level && !seenYears.has(section.year_level)) {
      seenYears.add(section.year_level);
      yearOptions.push({ value: section.year_level, label: section.year_level });
    }
  }

  const seenSections = new Set<string>();
  const sectionOptions: CohortFilterOption[] = [];
  for (const section of classSections) {
    if (selection.studentCourseId && section.course_id !== selection.studentCourseId) {
      continue;
    }
    if (selection.studentMajorId && section.major_id !== selection.studentMajorId) {
      continue;
    }
    if (selection.studentYearLevel && section.year_level !== selection.studentYearLevel) {
      continue;
    }
    if (section.section && !seenSections.has(section.section)) {
      seenSections.add(section.section);
      sectionOptions.push({
        value: section.section,
        label: `Sec ${section.section}`,
      });
    }
  }

  const quickSectionOptions = classSections.map((section) => {
    const courseCode =
      section.courses?.code ??
      courses.find((c) => c.id === section.course_id)?.code;
    const majorCode =
      section.majors?.code ??
      majors.find((m) => m.id === section.major_id)?.code;
    return {
      value: section.id,
      label: formatCohortCode({
        courseCode,
        majorCode,
        yearLevel: section.year_level,
        section: section.section,
      }),
    };
  });

  return {
    courseOptions,
    majorOptions,
    yearOptions,
    sectionOptions,
    quickSectionOptions,
    hasMajorsForCourse: majorOptions.length > 0,
  };
}

/** Parse "HH:MM" (or "HH:MM:SS") to total minutes since midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

/** Format minutes since midnight as "HH:MM". */
export function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/** True when two schedules are on the same day and actually overlap in minutes. */
export function schedulesOverlapInMinutes(
  a: ClassSchedule,
  b: ClassSchedule,
): boolean {
  if (a.id === b.id || a.day_of_week !== b.day_of_week) return false;
  const aStart = toMinutes(a.start_time);
  const aEnd = toMinutes(a.end_time);
  const bStart = toMinutes(b.start_time);
  const bEnd = toMinutes(b.end_time);
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Build matrix row timestamps dynamically from the displayed schedules.
 * - Expands earlier than 07:00 or later than 17:00 when schedules fall outside.
 * - Uses 30-minute rows when any schedule starts/ends off the hour so back-to-back
 *   half-hour classes (e.g. 08:00–09:30 and 09:30–11:00) never collide or report
 *   false overlaps.
 * - Keeps 12:00 as a single full-width midday recess band covering 12:00–13:00.
 */
export function computeTimeSlots(
  schedules: ClassSchedule[],
  baseline: string[] = DEFAULT_TIME_SLOTS,
): string[] {
  if (schedules.length === 0) return baseline;

  const baseMin = toMinutes(baseline[0] ?? "08:00");
  const baseMaxEnd = toMinutes(baseline[baseline.length - 1] ?? "16:00") + 60;

  let minStart = baseMin;
  let maxEnd = baseMaxEnd;
  let usesHalfHour = false;

  for (const row of schedules) {
    const start = toMinutes(row.start_time);
    const end = toMinutes(row.end_time);
    if (start % 60 !== 0 || end % 60 !== 0) {
      usesHalfHour = true;
    }
    if (start < minStart) {
      minStart = Math.floor(start / 60) * 60;
    }
    if (end > maxEnd) {
      maxEnd = Math.ceil(end / 60) * 60;
    }
  }

  const step = usesHalfHour ? 30 : 60;
  const slots: string[] = [];

  for (let t = minStart; t < maxEnd; t += step) {
    // 12:00–13:00 is represented by the single "12:00" midday recess band.
    if (t === RECESS_START_MIN) {
      slots.push(RECESS_TIME);
      continue;
    }
    if (t > RECESS_START_MIN && t < RECESS_END_MIN) {
      continue;
    }
    slots.push(formatMinutes(t));
  }

  return slots;
}

export interface MatrixSegment {
  schedule: ClassSchedule;
  startIndex: number;
  span: number;
  isContinuation: boolean;
}

function buildWindowSegment(
  schedule: ClassSchedule,
  windowStart: number,
  windowEnd: number,
  slotMinutes: number[],
  recessIndex: number,
  isContinuation: boolean,
): MatrixSegment | null {
  let startIndex = -1;
  for (let i = 0; i < slotMinutes.length; i += 1) {
    if (i === recessIndex) continue;
    if (slotMinutes[i] <= windowStart) {
      startIndex = i;
    }
  }
  if (startIndex < 0) {
    startIndex = recessIndex >= 0 ? recessIndex + 1 : 0;
  }

  let span = 0;
  for (let i = startIndex; i < slotMinutes.length; i += 1) {
    if (i === recessIndex) break;
    if (slotMinutes[i] >= windowEnd) break;
    span += 1;
  }

  // Guard against degenerate zero-span segments if end == start.
  if (span === 0 && windowEnd > windowStart) {
    span = 1;
  }
  return span > 0
    ? { schedule, startIndex, span, isContinuation }
    : null;
}

/**
 * Split a schedule into matrix segments, breaking cleanly across the 12:00–13:00
 * midday recess so classes like 11:00–13:30 remain visible in both morning and
 * afternoon blocks.
 */
export function segmentsForSchedule(
  schedule: ClassSchedule,
  timeSlots: string[],
): MatrixSegment[] {
  const slotMinutes = timeSlots.map(toMinutes);
  const recessIndex = timeSlots.indexOf(RECESS_TIME);

  const start = toMinutes(schedule.start_time);
  const end = toMinutes(schedule.end_time);

  // Crosses the 12:00–13:00 recess band: split into pre-recess and post-recess segments.
  if (
    recessIndex >= 0 &&
    start < RECESS_START_MIN &&
    end > RECESS_END_MIN
  ) {
    const morning = buildWindowSegment(
      schedule,
      start,
      RECESS_START_MIN,
      slotMinutes,
      recessIndex,
      false,
    );
    const afternoon = buildWindowSegment(
      schedule,
      RECESS_END_MIN,
      end,
      slotMinutes,
      recessIndex,
      true,
    );
    return [morning, afternoon].filter(
      (segment): segment is MatrixSegment => segment !== null,
    );
  }

  // Entirely inside 12:00–13:00 recess: place on the first afternoon slot.
  if (
    recessIndex >= 0 &&
    start >= RECESS_START_MIN &&
    end <= RECESS_END_MIN
  ) {
    const fallbackStart = recessIndex + 1 < slotMinutes.length ? recessIndex + 1 : 0;
    return [
      {
        schedule,
        startIndex: fallbackStart,
        span: 1,
        isContinuation: false,
      },
    ];
  }

  const single = buildWindowSegment(
    schedule,
    start,
    end,
    slotMinutes,
    recessIndex,
    false,
  );
  return single ? [single] : [];
}
