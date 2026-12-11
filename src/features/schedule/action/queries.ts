import { createClient } from "@/lib/supabase/server";
import type { QueryResult } from "@/types/action";
import type {
  ClassSchedule,
  ClassSection,
  ClassSectionOption,
  CourseRef,
  MajorRef,
  PersonRef,
  ScheduleFilters,
  StudentOption,
  StudentSubjectEnrollment,
  StudentTimetable,
  Subject,
  SubjectType,
} from "../types";

type Client = Awaited<ReturnType<typeof createClient>>;

const SUBJECT_SELECT =
  "id, code, name, units, created_at, updated_at";

const SECTION_SELECT = `
  id,
  course_id,
  major_id,
  year_level,
  section,
  adviser_id,
  academic_year,
  created_at,
  updated_at,
  courses ( id, code, name ),
  majors ( id, code, name )
`;

const ASSIGNMENT_SELECT = `
  id,
  class_section_id,
  subject_id,
  teacher_id,
  day_of_week,
  start_time,
  end_time,
  subject_type,
  room,
  created_at,
  updated_at,
  subjects ( id, code, name, units ),
  class_sections!inner (
    ${SECTION_SELECT}
  )
`;

const ENROLLMENT_SELECT = `
  id,
  student_id,
  subject_id,
  class_section_id,
  enrollment_type,
  academic_year,
  is_active,
  created_at,
  updated_at,
  subjects ( id, code, name, units ),
  students ( id, student_id, first_name, last_name, year_level, section ),
  class_sections (
    id, course_id, major_id, year_level, section, adviser_id, academic_year,
    courses ( id, code, name ),
    majors ( id, code, name )
  )
`;

interface SectionRow {
  id: string;
  course_id: string | null;
  major_id: string | null;
  year_level: string;
  section: string;
  adviser_id: string | null;
  academic_year: string;
  created_at?: string;
  updated_at?: string;
  courses?: CourseRef | null;
  majors?: MajorRef | null;
}

interface AssignmentRow {
  id: string;
  class_section_id: string;
  subject_id: string;
  teacher_id: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  subject_type: SubjectType;
  room: string | null;
  created_at?: string;
  updated_at?: string;
  subjects?: Subject | null;
  class_sections?: SectionRow | null;
}

/** Names live on `personnel`; `profiles.id === personnel.id`. */
async function fetchPersonnelMap(
  supabase: Client,
  ids: Array<string | null | undefined>,
): Promise<Record<string, PersonRef>> {
  const unique = [...new Set(ids.filter(Boolean))] as string[];
  if (unique.length === 0) return {};

  const { data } = await supabase
    .from("personnel")
    .select("id, first_name, last_name")
    .in("id", unique);

  return Object.fromEntries(
    (data ?? []).map((p) => [
      p.id,
      { first_name: p.first_name, last_name: p.last_name },
    ]),
  );
}

function toSchedule(
  row: AssignmentRow,
  personnel: Record<string, PersonRef>,
): ClassSchedule {
  const section = row.class_sections;
  return {
    id: row.id,
    class_section_id: row.class_section_id,
    subject_id: row.subject_id,
    teacher_id: row.teacher_id,
    day_of_week: row.day_of_week,
    start_time: row.start_time,
    end_time: row.end_time,
    subject_type: row.subject_type,
    room: row.room,
    academic_year: section?.academic_year ?? "",
    course_id: section?.course_id ?? null,
    major_id: section?.major_id ?? null,
    year_level: section?.year_level ?? "",
    section: section?.section ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
    subjects: row.subjects ?? null,
    personnel: row.teacher_id ? personnel[row.teacher_id] ?? null : null,
    courses: section?.courses ?? null,
    majors: section?.majors ?? null,
  };
}

/** Read class subject assignments with the cohort identity flattened on. */
async function fetchAssignments(
  filters: ScheduleFilters,
): Promise<QueryResult<ClassSchedule[]>> {
  const supabase = await createClient();

  let query = supabase
    .from("class_subject_assignments")
    .select(ASSIGNMENT_SELECT)
    .eq("class_sections.academic_year", filters.academicYear)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (filters.classSectionId) {
    query = query.eq("class_section_id", filters.classSectionId);
  }
  if (filters.courseId) {
    query = query.eq("class_sections.course_id", filters.courseId);
  }
  if (filters.majorId) {
    query = query.eq("class_sections.major_id", filters.majorId);
  }
  if (filters.yearLevel) {
    query = query.eq("class_sections.year_level", filters.yearLevel);
  }
  if (filters.section) {
    query = query.eq("class_sections.section", filters.section);
  }
  if (filters.teacherId) {
    query = query.eq("teacher_id", filters.teacherId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching class subject assignments:", error.message);
    return { success: false, data: [] };
  }

  const rows = (data ?? []) as unknown as AssignmentRow[];
  const personnel = await fetchPersonnelMap(
    supabase,
    rows.map((row) => row.teacher_id),
  );

  return {
    success: true,
    data: rows.map((row) => toSchedule(row, personnel)),
  };
}

/**
 * Whether the class-register tables exist.
 *
 * A missing migration should not look like an empty term: PostgREST reports
 * `PGRST205` when a table is absent, which is distinct from a query that
 * legitimately returns no rows.
 */
export type ScheduleSchemaStatus = "ready" | "missing" | "error";

export async function getScheduleSchemaStatus(): Promise<ScheduleSchemaStatus> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("class_sections")
    .select("id")
    .limit(1);

  if (!error) return "ready";
  if (error.code === "PGRST205") return "missing";

  console.error("Error checking schedule schema:", error.message);
  return "error";
}

/** ── Subjects ──────────────────────────────────────────────────────── */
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

/** Alias kept for form dropdowns. */
export async function getSubjectOptions(): Promise<QueryResult<Subject[]>> {
  return fetchSubjects();
}

/** ── Class sections ────────────────────────────────────────────────── */

/**
 * Resolve the class section for a student's course + major + year + section.
 * Returns null when no matching section exists for the term.
 */
export async function resolveClassSectionId(
  student: {
    course_id?: string | null;
    major_id?: string | null;
    year_level?: string | null;
    section?: string | null;
  },
  academicYear: string,
): Promise<string | null> {
  if (!student.year_level || !student.section) return null;

  const supabase = await createClient();
  let query = supabase
    .from("class_sections")
    .select("id")
    .eq("academic_year", academicYear)
    .eq("year_level", student.year_level)
    .eq("section", student.section);

  query = student.course_id
    ? query.eq("course_id", student.course_id)
    : query.is("course_id", null);
  query = student.major_id
    ? query.eq("major_id", student.major_id)
    : query.is("major_id", null);

  const { data, error } = await query.limit(1).maybeSingle();

  if (error) {
    console.error("Error resolving class section:", error.message);
    return null;
  }

  if (data?.id) return data.id;

  // Fallback: if student has a major specified but the class section is general
  // (major_id is null), match against the general cohort.
  if (student.major_id) {
    let fallback = supabase
      .from("class_sections")
      .select("id")
      .eq("academic_year", academicYear)
      .eq("year_level", student.year_level)
      .eq("section", student.section)
      .is("major_id", null);

    fallback = student.course_id
      ? fallback.eq("course_id", student.course_id)
      : fallback.is("course_id", null);

    const { data: fallbackData } = await fallback.limit(1).maybeSingle();
    if (fallbackData?.id) return fallbackData.id;
  }

  return null;
}

/** All class sections for a term, with adviser names and derived counts. */
export async function getClassSections(
  academicYear: string,
): Promise<QueryResult<ClassSection[]>> {
  const supabase = await createClient();

  const [{ data, error }, assignmentRows, studentRows] = await Promise.all([
    supabase
      .from("class_sections")
      .select(SECTION_SELECT)
      .eq("academic_year", academicYear)
      .order("year_level", { ascending: true })
      .order("section", { ascending: true }),
    supabase
      .from("class_subject_assignments")
      .select("class_section_id, subject_id, class_sections!inner ( academic_year )")
      .eq("class_sections.academic_year", academicYear),
    supabase
      .from("students")
      .select("id, course_id, major_id, year_level, section"),
  ]);

  if (error) {
    console.error("Error fetching class sections:", error.message);
    return { success: false, data: [] };
  }

  const rows = (data ?? []) as unknown as SectionRow[];
  const personnel = await fetchPersonnelMap(
    supabase,
    rows.map((row) => row.adviser_id),
  );

  // Distinct subject count per section.
  const subjectsBySection = new Map<string, Set<string>>();
  for (const row of (assignmentRows.data ?? []) as Array<{
    class_section_id: string;
    subject_id: string;
  }>) {
    const set = subjectsBySection.get(row.class_section_id) ?? new Set<string>();
    set.add(row.subject_id);
    subjectsBySection.set(row.class_section_id, set);
  }

  // Student count per cohort identity.
  const studentsByCohort = new Map<string, number>();
  for (const row of (studentRows.data ?? []) as Array<{
    course_id: string | null;
    major_id: string | null;
    year_level: string | null;
    section: string | null;
  }>) {
    const key = cohortKey(row.course_id, row.major_id, row.year_level, row.section);
    studentsByCohort.set(key, (studentsByCohort.get(key) ?? 0) + 1);
  }

  return {
    success: true,
    data: rows.map((row) => ({
      ...row,
      adviser: row.adviser_id ? personnel[row.adviser_id] ?? null : null,
      subject_count: subjectsBySection.get(row.id)?.size ?? 0,
      student_count:
        studentsByCohort.get(
          cohortKey(row.course_id, row.major_id, row.year_level, row.section),
        ) ?? 0,
    })),
  };
}

function cohortKey(
  courseId: string | null | undefined,
  majorId: string | null | undefined,
  yearLevel: string | null | undefined,
  section: string | null | undefined,
): string {
  return [courseId ?? "", majorId ?? "", yearLevel ?? "", section ?? ""].join("|");
}

/** Class sections rendered as `BSIT — 2nd Year Sec A` labels. */
export async function getClassSectionOptions(
  academicYear: string,
): Promise<QueryResult<ClassSectionOption[]>> {
  const result = await getClassSections(academicYear);
  if (!result.success) return { success: false, data: [] };

  return {
    success: true,
    data: result.data.map((section) => {
      const course = section.courses?.code ?? "CLASS";
      const major = section.majors?.code ? ` ${section.majors.code}` : "";
      return {
        id: section.id,
        label: `${course}${major} — ${section.year_level} Sec ${section.section}`,
        course_id: section.course_id,
        major_id: section.major_id,
        year_level: section.year_level,
        section: section.section,
        academic_year: section.academic_year,
      };
    }),
  };
}

/** ── Timetables ────────────────────────────────────────────────────── */

export async function getClassSchedule(
  filters: ScheduleFilters,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchAssignments(filters);
}

/** Every assignment in a term. Guests read this for the master timetable. */
export async function getAllClassSchedules(
  academicYear: string,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchAssignments({ academicYear });
}

/** All classes taught by a faculty member. Signed-in only. */
export async function getFacultySchedule(
  teacherId: string,
  academicYear: string,
): Promise<QueryResult<ClassSchedule[]>> {
  return fetchAssignments({ academicYear, teacherId });
}

/**
 * A student's personal timetable.
 *
 * Regular load is every assignment on the student's own class section.
 * `student_subject_enrollments` then:
 *   * removes `dropped` subjects from the regular load;
 *   * appends `sit_in` / `added` subjects from the section the student
 *     attends (or any section offering that subject when none is chosen).
 */
export async function getStudentTimetable(
  studentId: string,
  academicYear: string,
): Promise<QueryResult<StudentTimetable>> {
  const supabase = await createClient();

  const [{ data: student }, enrollmentResult, allAssignments] =
    await Promise.all([
      supabase
        .from("students")
        .select("id, course_id, major_id, year_level, section")
        .eq("id", studentId)
        .maybeSingle(),
      supabase
        .from("student_subject_enrollments")
        .select(ENROLLMENT_SELECT)
        .eq("student_id", studentId)
        .eq("academic_year", academicYear)
        .order("created_at", { ascending: false }),
      fetchAssignments({ academicYear }),
    ]);

  const enrollments = mapEnrollments(enrollmentResult.data);

  if (!student) {
    return {
      success: true,
      data: { classSchedule: [], enrollments },
    };
  }

  const sectionId = await resolveClassSectionId(
    {
      course_id: student.course_id,
      major_id: student.major_id,
      year_level: student.year_level,
      section: student.section,
    },
    academicYear,
  );

  const yearSchedules = allAssignments.success ? allAssignments.data : [];

  const droppedSubjects = new Set(
    enrollments
      .filter((row) => row.enrollment_type === "dropped")
      .map((row) => row.subject_id),
  );

  const regular = yearSchedules.filter(
    (row) =>
      row.class_section_id === sectionId &&
      !droppedSubjects.has(row.subject_id),
  );

  const extra: ClassSchedule[] = [];

  for (const enrollment of enrollments) {
    if (enrollment.enrollment_type === "dropped") continue;
    if (!enrollment.is_active) continue;

    const match = yearSchedules.find((row) => {
      if (row.subject_id !== enrollment.subject_id) return false;
      if (enrollment.class_section_id) {
        return row.class_section_id === enrollment.class_section_id;
      }
      return true;
    });

    if (match) extra.push({ ...match, isRetake: true });
  }

  const seen = new Set<string>();
  const classSchedule = [...regular, ...extra].filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });

  return {
    success: allAssignments.success,
    data: { classSchedule, enrollments },
  };
}

function mapEnrollments(
  rows: Array<Record<string, unknown>> | null | undefined,
): StudentSubjectEnrollment[] {
  return (rows ?? []).map((row) => ({
    id: String(row.id),
    student_id: String(row.student_id),
    subject_id: String(row.subject_id),
    class_section_id: (row.class_section_id as string | null) ?? null,
    enrollment_type: row.enrollment_type as StudentSubjectEnrollment["enrollment_type"],
    academic_year: String(row.academic_year),
    is_active: Boolean(row.is_active),
    created_at: row.created_at as string | undefined,
    updated_at: row.updated_at as string | undefined,
    subjects: (row.subjects as Subject | null) ?? null,
    students: (row.students as StudentSubjectEnrollment["students"]) ?? null,
    class_sections:
      (row.class_sections as ClassSection | null) ?? null,
  }));
}

/** All student subject exceptions for admin management. */
export async function getAllStudentEnrollments(
  academicYear: string,
): Promise<QueryResult<StudentSubjectEnrollment[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("student_subject_enrollments")
    .select(ENROLLMENT_SELECT)
    .eq("academic_year", academicYear)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching student enrollments:", error.message);
    return { success: false, data: [] };
  }

  return {
    success: true,
    data: mapEnrollments(data as Array<Record<string, unknown>> | null),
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

/** Faculty profiles joined to personnel names in code. */
export async function getFacultyOptions(): Promise<QueryResult<FacultyOption[]>> {
  const supabase = await createClient();

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id")
    .in("role_id", [0, 1])
    .order("id", { ascending: true });

  if (profilesError) {
    console.error("Error fetching faculty profiles:", profilesError.message);
    return { success: false, data: [] };
  }

  const profileIds = (profiles ?? []).map((p) => p.id);

  let personnelMap: Record<
    string,
    { first_name: string; last_name: string; employee_id: string | null }
  > = {};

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
      const person = personnelMap[row.id];
      return {
        id: row.id,
        first_name: person?.first_name ?? "",
        last_name: person?.last_name ?? "",
        employee_id: person?.employee_id ?? null,
      };
    }) as FacultyOption[],
  };
}

/** All students for enrollment dropdowns. */
export async function getStudentOptions(): Promise<QueryResult<StudentOption[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("students")
    .select(
      "id, student_id, first_name, last_name, course_id, major_id, year_level, section, courses ( id, code, name )",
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
      course_id: row.course_id,
      major_id: row.major_id,
      year_level: row.year_level,
      section: row.section,
    })) as StudentOption[],
  };
}