import type {
  ClassSchedule,
  ClassSection,
  ScheduleUserInfo,
  Subject,
} from "../types";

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

export function formatSection(section: ClassSection): string {
  const course = section.courses?.code ?? "CLASS";
  const major = section.majors?.code ? ` ${section.majors.code}` : "";
  return `${course}${major} — ${section.year_level} Sec ${section.section}`;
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
