export interface Subject {
  id: string;
  code: string;
  name: string;
  units: number;
  created_at?: string;
  updated_at?: string;
}

export interface ClassSchedule {
  id: string;
  course_id?: string | null;
  year_level: string;
  section: string;
  major_id?: string | null;
  subject_id: string;
  instructor_id?: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room?: string | null;
  academic_year: string;
  created_at?: string;
  updated_at?: string;
  /** Embedded subject. */
  subjects?: Subject | null;
  /** Embedded instructor personnel record. */
  personnel?: { first_name: string; last_name: string } | null;
}

export interface StudentSubjectOverride {
  id: string;
  student_id: string;
  subject_id: string;
  class_schedule_id?: string | null;
  academic_year: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  subjects?: Subject | null;
}

/** A single day's schedule view: all classes for one day of the week. */
export interface DaySchedule {
  day: string;
  classes: ClassSchedule[];
}

/** A student's personal timetable: class schedule + per-subject overrides. */
export interface StudentTimetable {
  classSchedule: ClassSchedule[];
  overrides: StudentSubjectOverride[];
}

/** Filter values for the public class schedule view. */
export interface ScheduleFilters {
  courseId?: string | null;
  yearLevel?: string | null;
  section?: string | null;
  majorId?: string | null;
  academicYear: string;
}

/** Day-of-week labels used by the timetable matrix. */
export const DAYS_OF_WEEK = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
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
  year_level?: string | null;
  section?: string | null;
}

export interface ClassScheduleOption {
  id: string;
  subject_id: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
}
