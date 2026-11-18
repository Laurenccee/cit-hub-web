import { createClient } from "@/lib/supabase/server";
import type { QueryResult } from "@/types/action";
import type {
  ClassSchedule,
  Subject,
  StudentSubjectOverride,
  StudentTimetable,
  ScheduleFilters,
} from "../types";

const SUBJECT_SELECT = "id, code, name, units, created_at, updated_at";

/** Subject catalog. Publicly readable. */
async function fetchSubjects(): Promise<QueryResult<Subject[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("subjects")
    .select(SUBJECT_SELECT)
    .order("code", { ascending: true });

  if (error) {
    console.error("Error fetching subjects:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as Subject[] };
}

export async function getSubjects(): Promise<QueryResult<Subject[]>> {
  return fetchSubjects();
}

/** Class schedules with embedded subject. Instructor joined separately
 * because class_schedules.instructor_id references profiles(id), not
 * personnel(id) — Supabase can't auto-embed personnel without a FK.
 */
const CLASS_SCHEDULE_SELECT =
  "*, subjects ( id, code, name, units )";

async function fetchClassSchedules(
  filters: ScheduleFilters,
): Promise<QueryResult<ClassSchedule[]>> {
  const supabase = await createClient();

  let query = supabase
    .from("class_schedules")
    .select(CLASS_SCHEDULE_SELECT)
    .eq("academic_year", filters.academicYear)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (filters.courseId) {
    query = query.eq("course_id", filters.courseId);
  }
  if (filters.yearLevel) {
    query = query.eq("year_level", filters.yearLevel);
  }
  if (filters.section) {
    query = query.eq("section", filters.section);
  }
  if (filters.majorId) {
    query = query.eq("major_id", filters.majorId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching class schedules:", error.message);
    return { success: false, data: [] };
  }

  // Join instructor names from personnel (profiles.id === personnel.id).
  const instructorIds = [
    ...new Set(
      (data ?? [])
        .map((row) => row.instructor_id)
        .filter(Boolean),
    ),
  ] as string[];

  let personnelMap: Record<string, { first_name: string; last_name: string }> =
    {};

  if (instructorIds.length > 0) {
    const { data: personnel } = await supabase
      .from("personnel")
      .select("id, first_name, last_name")
      .in("id", instructorIds);

    if (personnel) {
      personnelMap = Object.fromEntries(
        personnel.map((p) => [p.id, { first_name: p.first_name, last_name: p.last_name }]),
      );
    }
  }

  const schedules: ClassSchedule[] = (data ?? []).map((row) => ({
    ...row,
    personnel: row.instructor_id
      ? personnelMap[row.instructor_id] ?? null
      : null,
  }));

  return { success: true, data: schedules };
}

export async function getClassSchedule(
  filters: ScheduleFilters,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchClassSchedules(filters);
}

/** All classes taught by a faculty member. Signed-in only. */
async function fetchFacultySchedule(
  instructorId: string,
  academicYear: string,
): Promise<QueryResult<ClassSchedule[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("class_schedules")
    .select(CLASS_SCHEDULE_SELECT)
    .eq("instructor_id", instructorId)
    .eq("academic_year", academicYear)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    console.error("Error fetching faculty schedule:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as ClassSchedule[] };
}

export async function getFacultySchedule(
  instructorId: string,
  academicYear: string,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchFacultySchedule(instructorId, academicYear);
}

/** Student's personal timetable: class schedule + subject overrides.
 * Signed-in only — reads student_subject_overrides which is auth-gated.
 */
async function fetchStudentTimetable(
  studentId: string,
  academicYear: string,
): Promise<QueryResult<StudentTimetable>> {
  const supabase = await createClient();

  // Get the student's class profile (course, year, section, major)
  const { data: student } = await supabase
    .from("students")
    .select(
      "id, course_id, year_level, section, major_id, profiles ( id, role_id )",
    )
    .eq("id", studentId)
    .maybeSingle();

  // Get class schedules matching the student's class section
  const classFilters: ScheduleFilters = {
    yearLevel: student?.year_level ?? null,
    section: student?.section ?? null,
    majorId: student?.major_id ?? null,
    courseId: student?.course_id ?? null,
    academicYear,
  };

  const [classResult, overrideResult] = await Promise.all([
    fetchClassSchedules(classFilters),
    supabase
      .from("student_subject_overrides")
      .select(
        "*, subjects ( id, code, name, units ), class_schedules ( id, day_of_week, start_time, end_time, room )",
      )
      .eq("student_id", studentId)
      .eq("academic_year", academicYear)
      .eq("is_active", true),
  ]);

  const overrides: StudentSubjectOverride[] = (overrideResult.data ?? []).map(
    (row) => ({
      id: row.id,
      student_id: row.student_id,
      subject_id: row.subject_id,
      class_schedule_id: row.class_schedule_id,
      academic_year: row.academic_year,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      subjects: row.subjects as Subject | null,
    }),
  );

  return {
    success: classResult.success,
    data: {
      classSchedule: classResult.data ?? [],
      overrides,
    } as StudentTimetable,
  };
}

export async function getStudentTimetable(
  studentId: string,
  academicYear: string,
): Promise<QueryResult<StudentTimetable>> {
  return fetchStudentTimetable(studentId, academicYear);
}

/** All subjects for dropdowns. Publicly readable. */
export async function getSubjectOptions(): Promise<QueryResult<Subject[]>> {
  return fetchSubjects();
}

/** All class schedules for admin management. Signed-in only. */
export async function getAllClassSchedules(
  academicYear: string,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchClassSchedules({ academicYear });
}

/** All student subject overrides for admin management. Signed-in only. */
export async function getAllStudentSubjectOverrides(
  academicYear: string,
): Promise<QueryResult<StudentSubjectOverride[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("student_subject_overrides")
    .select(
      "*, subjects ( id, code, name ), students ( id, student_id, first_name, last_name )",
    )
    .eq("academic_year", academicYear)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching student subject overrides:", error.message);
    return { success: false, data: [] };
  }

  return {
    success: true,
    data: (data ?? []).map((row) => ({
      id: row.id,
      student_id: row.student_id,
      subject_id: row.subject_id,
      class_schedule_id: row.class_schedule_id,
      academic_year: row.academic_year,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      subjects: row.subjects as Subject | null,
    })) as StudentSubjectOverride[],
  };
}

/** ── Lookup lists for admin forms ──────────────────────────────────── */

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

/** All courses for dropdowns. */
export async function getCourseOptions(): Promise<QueryResult<CourseOption[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("courses")
    .select("id, code, name")
    .order("code", { ascending: true });

  if (error) {
    console.error("Error fetching courses:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as CourseOption[] };
}

/** All majors for dropdowns. */
export async function getMajorOptions(): Promise<QueryResult<MajorOption[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("majors")
    .select("id, code, name")
    .order("code", { ascending: true });

  if (error) {
    console.error("Error fetching majors:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as MajorOption[] };
}

/** All faculty (personnel with role_id = 1) for instructor dropdowns.
 * Fetches profiles and personnel separately and joins in code because
 * Supabase can't auto-embed personnel through profiles without a cached FK.
 */
export async function getFacultyOptions(): Promise<QueryResult<FacultyOption[]>> {
  const supabase = await createClient();

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id")
    .eq("role_id", 1)
    .order("id", { ascending: true });

  if (profilesError) {
    console.error("Error fetching faculty profiles:", profilesError.message);
    return { success: false, data: [] };
  }

  const profileIds = (profiles ?? []).map((p) => p.id);

  let personnelMap: Record<string, { first_name: string; last_name: string; employee_id: string | null }> =
    {};

  if (profileIds.length > 0) {
    const { data: personnel } = await supabase
      .from("personnel")
      .select("id, first_name, last_name, employee_id")
      .in("id", profileIds);

    if (personnel) {
      personnelMap = Object.fromEntries(
        personnel.map((p) => [
          p.id,
          {
            first_name: p.first_name,
            last_name: p.last_name,
            employee_id: p.employee_id,
          },
        ]),
      );
    }
  }

  return {
    success: true,
    data: (profiles ?? []).map((row) => {
      const p = personnelMap[row.id];
      return {
        id: row.id,
        first_name: p?.first_name ?? "",
        last_name: p?.last_name ?? "",
        employee_id: p?.employee_id ?? null,
      };
    }) as FacultyOption[],
  };
}

/** All students for override dropdowns. */
export async function getStudentOptions(): Promise<QueryResult<StudentOption[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("students")
    .select(
      "id, student_id, first_name, last_name, course_id, year_level, section, courses ( id, code, name )",
    )
    .order("last_name", { ascending: true });

  if (error) {
    console.error("Error fetching students:", error.message);
    return { success: false, data: [] };
  }

  return {
    success: true,
    data: (data ?? []).map((row) => ({
      id: row.id,
      student_id: row.student_id,
      first_name: row.first_name,
      last_name: row.last_name,
      course: ((row.courses as unknown) as { name: string } | null)?.name ?? null,
      year_level: row.year_level,
      section: row.section,
    })) as StudentOption[],
  };
}

