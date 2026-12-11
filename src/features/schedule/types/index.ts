/** Subjects are delivered either as a lecture or as a laboratory section. */
export const SUBJECT_TYPES = [
  { value: "lecture", label: "Lecture", short: "LEC" },
  { value: "laboratory", label: "Laboratory", short: "LAB" },
] as const;

export type SubjectType = (typeof SUBJECT_TYPES)[number]["value"];

export interface Subject {
  id: string;
  code: string;
  name: string;
  /** Credit units; fractional values such as 4.25 are allowed. */
  units: number;
  created_at?: string;
  updated_at?: string;
}

/** "3" for whole credits, "4.25" for fractional ones — never "4.00". */
export function formatUnits(
  units: number | string | null | undefined,
): string {
  const value =
    typeof units === "string" ? Number.parseFloat(units) : units ?? 0;
  if (typeof value !== "number" || !Number.isFinite(value)) return "0";
  return Number.isInteger(value)
    ? String(value)
    : String(Number(value.toFixed(2)));
}

/** Short badge label for a subject's delivery kind. */
export function subjectTypeShort(type?: SubjectType | null): string {
  return SUBJECT_TYPES.find((entry) => entry.value === type)?.short ?? "LEC";
}

/** Long label for a subject's delivery kind. */
export function subjectTypeLabel(type?: SubjectType | null): string {
  return SUBJECT_TYPES.find((entry) => entry.value === type)?.label ?? "Lecture";
}

export interface CourseRef {
  id: string;
  code: string;
  name: string;
}

export interface MajorRef {
  id: string;
  code: string;
  name: string;
}

export interface PersonRef {
  first_name: string;
  last_name: string;
}

/** A class cohort: every student sharing course + major + year + section. */
export interface ClassSection {
  id: string;
  course_id?: string | null;
  major_id?: string | null;
  year_level: string;
  section: string;
  adviser_id?: string | null;
  academic_year: string;
  created_at?: string;
  updated_at?: string;
  courses?: CourseRef | null;
  majors?: MajorRef | null;
  /** Adviser name joined in code from `personnel`. */
  adviser?: PersonRef | null;
  /** Derived counts for the desk. */
  subject_count?: number;
  student_count?: number;
}

/**
 * A flattened `class_subject_assignments` row.
 *
 * The database is normalised (the cohort lives on `class_sections`), but the
 * timetable only ever needs one shape, so reads flatten the section identity
 * onto the assignment. `id` is the assignment id.
 */
export interface ClassSchedule {
  id: string;
  class_section_id: string;
  subject_id: string;
  teacher_id?: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  /** Lecture or laboratory for this specific slot. */
  subject_type: SubjectType;
  room?: string | null;
  /** Denormalised from the owning class section. */
  academic_year: string;
  course_id?: string | null;
  major_id?: string | null;
  year_level: string;
  section: string;
  created_at?: string;
  updated_at?: string;
  /** Embedded subject. */
  subjects?: Subject | null;
  /** Teacher name joined in code from `personnel`. */
  personnel?: PersonRef | null;
  courses?: CourseRef | null;
  majors?: MajorRef | null;
  /** True when the row was attached to this student as an exception. */
  isRetake?: boolean;
}

export type EnrollmentType = "sit_in" | "added" | "dropped";

export interface StudentSubjectEnrollment {
  id: string;
  student_id: string;
  subject_id: string;
  class_section_id?: string | null;
  enrollment_type: EnrollmentType;
  academic_year: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  subjects?: Subject | null;
  students?: {
    id: string;
    student_id?: string | null;
    first_name: string;
    last_name: string;
    year_level?: string | null;
    section?: string | null;
  } | null;
  class_sections?: ClassSection | null;
}

/** A single day's schedule view: all classes for one day of the week. */
export interface DaySchedule {
  day: string;
  classes: ClassSchedule[];
}

/** A student's personal timetable: class load plus their exceptions. */
export interface StudentTimetable {
  classSchedule: ClassSchedule[];
  enrollments: StudentSubjectEnrollment[];
}

/** Filter values for the class timetable views. */
export interface ScheduleFilters {
  classSectionId?: string | null;
  courseId?: string | null;
  yearLevel?: string | null;
  section?: string | null;
  majorId?: string | null;
  teacherId?: string | null;
  academicYear: string;
}

/** Day-of-week labels used by the timetable matrix. */
export const DAYS_OF_WEEK = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number]["value"];

export type ScheduleView = "student" | "faculty" | "class";

/** Lookup option types for admin forms. */
export interface CourseOption {
  id: string;
  code: string;
  name: string;
}

export interface MajorOption {
  id: string;
  code: string;
  name: string;
}

export interface FacultyOption {
  id: string;
  first_name: string;
  last_name: string;
  employee_id?: string | null;
}

export interface StudentOption {
  id: string;
  student_id?: string | null;
  first_name: string;
  last_name: string;
  course?: string | null;
  course_id?: string | null;
  major_id?: string | null;
  year_level?: string | null;
  section?: string | null;
}

export interface ClassSectionOption {
  id: string;
  label: string;
  course_id?: string | null;
  major_id?: string | null;
  year_level: string;
  section: string;
  academic_year: string;
}
