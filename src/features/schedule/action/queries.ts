import { createClient } from "@/lib/supabase/server";
import { type QueryResult } from "@/types/action";
import type {
  ClassSchedule,
  ClassSection,
  CourseOption,
  EnrollmentType,
  FacultyOption,
  MajorOption,
  PersonRef,
  ScheduleFilters,
  StudentOption,
  StudentSubjectEnrollment,
  StudentTimetable,
  Subject,
  SubjectType,
} from "../types";

type Client = Awaited<ReturnType<typeof createClient>>;
type RawRelation<T> = T | T[] | null;
type RawLookupRef = { id: string; code: string; name: string };
type RawSubjectRef = Pick<Subject, "id" | "code" | "name" | "units">;

interface RawSectionRow {
  id: string;
  course_id: string | null;
  major_id: string | null;
  year_level: string;
  section: string;
  adviser_id: string | null;
  academic_year: string;
  created_at: string;
  updated_at: string;
  courses: RawRelation<RawLookupRef>;
  majors: RawRelation<RawLookupRef>;
}

interface RawAssignmentRow {
  id: string;
  class_section_id: string;
  subject_id: string;
  teacher_id: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  subject_type: string;
  room: string | null;
  created_at: string;
  updated_at: string;
  subjects: RawRelation<RawSubjectRef>;
  class_sections: RawRelation<RawSectionRow>;
}

interface RawEnrollmentRow {
  id: string;
  student_id: string;
  subject_id: string;
  class_section_id: string | null;
  enrollment_type: string;
  academic_year: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  subjects: RawRelation<RawSubjectRef>;
  students: RawRelation<{
    id: string;
    student_id: string | null;
    first_name: string;
    last_name: string;
    year_level: string | null;
    section: string | null;
  }>;
  class_sections: RawRelation<
    Omit<RawSectionRow, "created_at" | "updated_at">
  >;
}

function firstRelation<T>(value: RawRelation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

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

function classSectionRowsQuery(supabase: Client) {
  return supabase.from("class_sections").select(SECTION_SELECT);
}

function assignmentRowsQuery(supabase: Client) {
  return supabase.from("class_subject_assignments").select(ASSIGNMENT_SELECT);
}

function enrollmentRowsQuery(supabase: Client) {
  return supabase.from("student_subject_enrollments").select(ENROLLMENT_SELECT);
}

function toSubjectType(value: string): SubjectType {
  if (value === "lecture" || value === "laboratory") return value;
  throw new Error(`Unsupported subject type returned by the database: ${value}`);
}

function toEnrollmentType(value: string): EnrollmentType {
  if (value === "sit_in" || value === "added" || value === "dropped") {
    return value;
  }
  throw new Error(`Unsupported enrollment type returned by the database: ${value}`);
}

/** Names live on `personnel`; `profiles.id === personnel.id`. */
async function fetchPersonnelMap(
  supabase: Client,
  ids: Array<string | null | undefined>,
): Promise<QueryResult<Record<string, PersonRef>>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return { success: true, data: {} };

  const { data, error } = await supabase
    .from("personnel")
    .select("id, first_name, last_name")
    .in("id", unique);

  if (error) return { success: false, error };

  const people: Array<{ id: string; first_name: string; last_name: string }> = data;
  return {
    success: true,
    data: Object.fromEntries(
      people.map((p) => [
      p.id,
      { first_name: p.first_name, last_name: p.last_name },
      ]),
    ),
  };
}

function toSchedule(
  row: RawAssignmentRow,
  personnel: Record<string, PersonRef>,
): ClassSchedule {
  const section = firstRelation(row.class_sections);
  return {
    id: row.id,
    class_section_id: row.class_section_id,
    subject_id: row.subject_id,
    teacher_id: row.teacher_id,
    day_of_week: row.day_of_week,
    start_time: row.start_time,
    end_time: row.end_time,
    subject_type: toSubjectType(row.subject_type),
    room: row.room,
    academic_year: section?.academic_year ?? "",
    course_id: section?.course_id ?? null,
    major_id: section?.major_id ?? null,
    year_level: section?.year_level ?? "",
    section: section?.section ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
    subjects: firstRelation(row.subjects),
    personnel: row.teacher_id ? personnel[row.teacher_id] ?? null : null,
    courses: section ? firstRelation(section.courses) : null,
    majors: section ? firstRelation(section.majors) : null,
  };
}

/** Read class subject assignments with the cohort identity flattened on. */
async function fetchAssignments(
  filters: ScheduleFilters,
): Promise<QueryResult<ClassSchedule[]>> {
  const supabase = await createClient();

  let query = assignmentRowsQuery(supabase)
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
    return { success: false, error };
  }

  const rows: RawAssignmentRow[] = data;
  const personnelResult = await fetchPersonnelMap(
    supabase,
    rows.map((row) => row.teacher_id),
  );
  if (!personnelResult.success) {
    console.error("Error fetching schedule personnel:", personnelResult.error.message);
    return { success: false, error: personnelResult.error };
  }

  return {
    success: true,
    data: rows.map((row) => toSchedule(row, personnelResult.data)),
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
    return { success: false, error };
  }

  const subjects: Subject[] = data;
  return { success: true, data: subjects };
}

export async function getSubjects(): Promise<QueryResult<Subject[]>> {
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
    throw new Error(error.message);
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

    const { data: fallbackData, error: fallbackError } = await fallback
      .limit(1)
      .maybeSingle();
    if (fallbackError) {
      console.error("Error resolving fallback class section:", fallbackError.message);
      throw new Error(fallbackError.message);
    }
    if (fallbackData?.id) return fallbackData.id;
  }

  return null;
}

/** All class sections for a term, with adviser names and derived counts. */
export async function getClassSections(
  academicYear: string,
): Promise<QueryResult<ClassSection[]>> {
  const supabase = await createClient();

  const [sectionResult, assignmentRows, studentRows] = await Promise.all([
    classSectionRowsQuery(supabase)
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

  if (sectionResult.error) {
    console.error("Error fetching class sections:", sectionResult.error.message);
    return { success: false, error: sectionResult.error };
  }
  if (assignmentRows.error) {
    console.error("Error fetching class section assignments:", assignmentRows.error.message);
    return { success: false, error: assignmentRows.error };
  }
  if (studentRows.error) {
    console.error("Error fetching class section students:", studentRows.error.message);
    return { success: false, error: studentRows.error };
  }

  const rows: RawSectionRow[] = sectionResult.data;
  const assignments: Array<{ class_section_id: string; subject_id: string }> =
    assignmentRows.data;
  const students: Array<{
    id: string;
    course_id: string | null;
    major_id: string | null;
    year_level: string | null;
    section: string | null;
  }> = studentRows.data;
  const personnelResult = await fetchPersonnelMap(
    supabase,
    rows.map((row) => row.adviser_id),
  );
  if (!personnelResult.success) {
    console.error("Error fetching class advisers:", personnelResult.error.message);
    return { success: false, error: personnelResult.error };
  }

  // Distinct subject count per section.
  const subjectsBySection = new Map<string, Set<string>>();
  for (const row of assignments) {
    const set = subjectsBySection.get(row.class_section_id) ?? new Set<string>();
    set.add(row.subject_id);
    subjectsBySection.set(row.class_section_id, set);
  }

  // Student count per cohort identity.
  const studentsByCohort = new Map<string, number>();
  for (const row of students) {
    const key = cohortKey(row.course_id, row.major_id, row.year_level, row.section);
    studentsByCohort.set(key, (studentsByCohort.get(key) ?? 0) + 1);
  }

  return {
    success: true,
    data: rows.map((row) => ({
      ...row,
      courses: firstRelation(row.courses),
      majors: firstRelation(row.majors),
      adviser: row.adviser_id
        ? personnelResult.data[row.adviser_id] ?? null
        : null,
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

/** ── Timetables ────────────────────────────────────────────────────── */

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

  const [studentResult, enrollmentResult, allAssignments] = await Promise.all([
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

  if (studentResult.error) {
    console.error("Error fetching timetable student:", studentResult.error.message);
    return { success: false, error: studentResult.error };
  }
  if (enrollmentResult.error) {
    console.error("Error fetching student enrollments:", enrollmentResult.error.message);
    return { success: false, error: enrollmentResult.error };
  }
  if (!allAssignments.success) {
    return { success: false, error: allAssignments.error };
  }

  const student: {
    id: string;
    course_id: string | null;
    major_id: string | null;
    year_level: string | null;
    section: string | null;
  } | null = studentResult.data;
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

  const yearSchedules = allAssignments.data;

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

    const matchingSectionId =
      enrollment.class_section_id ??
      yearSchedules.find((row) => row.subject_id === enrollment.subject_id)
        ?.class_section_id ??
      null;

    if (!matchingSectionId) continue;

    const matches = yearSchedules.filter(
      (row) =>
        row.subject_id === enrollment.subject_id &&
        row.class_section_id === matchingSectionId,
    );

    for (const match of matches) {
      extra.push({
        ...match,
        isRetake: true,
        exceptionType: enrollment.enrollment_type,
      });
    }
  }

  const seen = new Set<string>();
  const classSchedule = [...regular, ...extra].filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });

  return {
    success: true,
    data: { classSchedule, enrollments },
  };
}

function mapEnrollments(rows: RawEnrollmentRow[]): StudentSubjectEnrollment[] {
  return rows.map((row) => ({
    id: row.id,
    student_id: row.student_id,
    subject_id: row.subject_id,
    class_section_id: row.class_section_id,
    enrollment_type: toEnrollmentType(row.enrollment_type),
    academic_year: row.academic_year,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    subjects: firstRelation(row.subjects),
    students: firstRelation(row.students),
    class_sections: (() => {
      const section = firstRelation(row.class_sections);
      return section
        ? {
            ...section,
            courses: firstRelation(section.courses),
            majors: firstRelation(section.majors),
          }
        : null;
    })(),
  }));
}

/** All student subject exceptions for admin management. */
export async function getAllStudentEnrollments(
  academicYear: string,
): Promise<QueryResult<StudentSubjectEnrollment[]>> {
  const supabase = await createClient();

  const { data, error } = await enrollmentRowsQuery(supabase)
    .eq("academic_year", academicYear)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching student enrollments:", error.message);
    return { success: false, error };
  }

  const rows: RawEnrollmentRow[] = data;
  return { success: true, data: mapEnrollments(rows) };
}

/** ── Lookup lists for admin forms ──────────────────────────────────── */

/** All courses for dropdowns. */
export async function getCourseOptions(): Promise<QueryResult<CourseOption[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("courses")
    .select("id, code, name")
    .order("code", { ascending: true });

  if (error) {
    console.error("Error fetching courses:", error.message);
    return { success: false, error };
  }

  const options: CourseOption[] = data;
  return { success: true, data: options };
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
    return { success: false, error };
  }

  const options: MajorOption[] = data;
  return { success: true, data: options };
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
    return { success: false, error: profilesError };
  }

  const profileRows: Array<{ id: string }> = profiles;
  const profileIds = profileRows.map((profile) => profile.id);

  let personnelMap: Record<
    string,
    { first_name: string; last_name: string; employee_id: string | null }
  > = {};

  if (profileIds.length > 0) {
    const { data: personnel, error: personnelError } = await supabase
      .from("personnel")
      .select("id, first_name, last_name, employee_id")
      .in("id", profileIds);

    if (personnelError) {
      console.error("Error fetching faculty personnel:", personnelError.message);
      return { success: false, error: personnelError };
    }
    const personnelRows: Array<{
      id: string;
      first_name: string;
      last_name: string;
      employee_id: string | null;
    }> = personnel;
    personnelMap = Object.fromEntries(
      personnelRows.map((p) => [
        p.id,
        {
          first_name: p.first_name,
          last_name: p.last_name,
          employee_id: p.employee_id,
        },
      ]),
    );
  }

  return {
    success: true,
    data: profileRows.map((row) => {
      const person = personnelMap[row.id];
      return {
        id: row.id,
        first_name: person?.first_name ?? "",
        last_name: person?.last_name ?? "",
        employee_id: person?.employee_id ?? null,
      };
    }),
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
    return { success: false, error };
  }

  const studentRows: Array<{
    id: string;
    student_id: string | null;
    first_name: string;
    last_name: string;
    course_id: string | null;
    major_id: string | null;
    year_level: string | null;
    section: string | null;
    courses: RawRelation<RawLookupRef>;
  }> = data;
  return {
    success: true,
    data: studentRows.map((row) => ({
      id: row.id,
      student_id: row.student_id,
      first_name: row.first_name,
      last_name: row.last_name,
      course: firstRelation(row.courses)?.name ?? null,
      course_id: row.course_id,
      major_id: row.major_id,
      year_level: row.year_level,
      section: row.section,
    })),
  };
}