import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { academicYearAliases } from "@/utils/formatters";
import type { QueryResult } from "@/types/action";
import { ORGANIZATION_SLUGS } from "../constants/seats";
import type { Course, Major, Student } from "../types";
import type { DirectoryStudent, PioneerRecord, RosterSeatStudent } from "../types";

const STUDENT_SELECT =
  "*, profiles ( email, role_id ), courses ( id, code, name ), majors ( id, code, name ), organization_members ( id, student_id, organization_id, role_id, academic_year, is_active, joined_at, organization_roles ( id, name, organization_id, organizations ( id, slug, name ) ) )";

async function fetchStudents(): Promise<QueryResult<Student[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("students")
    .select(STUDENT_SELECT)
    .order("last_name", { ascending: true });

  if (error) {
    console.error("Error fetching students:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as Student[] };
}

export async function getStudentDirectory(): Promise<QueryResult<DirectoryStudent[]>> {
  const result = await fetchStudents();

  if (!result.success) {
    return { success: false, data: [] };
  }

  return { success: true, data: result.data.map(toDirectoryStudent) };
}

function toCourseFields(student: Student) {
  return {
    course: student.courses?.name ?? student.courses?.code ?? "—",
    courseCode: student.courses?.code ?? null,
  };
}

function toMajorFields(student: Student) {
  return {
    major: student.majors?.name ?? null,
    majorId: student.major_id ?? student.majors?.id ?? null,
    majorCode: student.majors?.code ?? null,
  };
}

function toRfidFields(
  rfidUid: string | null | undefined,
): Pick<DirectoryStudent, "rfidStatus" | "nfcTag" | "rfidUid" | "rfidNote"> {
  if (!rfidUid) {
    return {
      rfidStatus: "unlinked",
      nfcTag: null,
      rfidUid,
      rfidNote: "No credential assigned",
    };
  }
  return {
    rfidStatus: "linked",
    nfcTag: `NFC-${rfidUid.slice(-6).toUpperCase()}`,
    rfidUid,
    rfidNote: null,
  };
}

function toDirectoryStudent(student: Student): DirectoryStudent {
  return {
    id: student.id,
    firstName: student.first_name,
    lastName: student.last_name,
    photoUrl: student.profile_picture_url,
    yearLevel: formatYearLevel(student.year_level),
    studentId: student.student_id ?? "—",
    ...toCourseFields(student),
    ...toMajorFields(student),
    ...toRfidFields(student.rfid_uid),
    source: student,
  };
}

function formatYearLevel(yearLevel?: string | null) {
  const raw = (yearLevel ?? "").trim();
  if (!raw) return "—";
  if (/year/i.test(raw)) return raw;
  return `${raw} Year`;
}

async function getCourses(): Promise<QueryResult<Course[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("courses")
    .select("id, code, name")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching courses:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as Course[] };
}

async function getMajors(): Promise<QueryResult<Major[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("majors")
    .select("id, code, name")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching majors:", error.message);
    return { success: false, data: [] };
  }

  return { success: true, data: (data ?? []) as Major[] };
}

export async function getStudentsPageData() {
  const [coursesResult, majorsResult] = await Promise.all([
    getCourses(),
    getMajors(),
  ]);

  return {
    courses: coursesResult.success ? coursesResult.data : [],
    majors: majorsResult.success ? majorsResult.data : [],
  };
}

/**
 * A Pioneer membership plus the roster columns the public desk may render.
 * The role embed carries the seat name and its roster rank.
 */
const PIONEER_MEMBER_SELECT =
  "id, academic_year, organization_roles!inner ( name, hierarchy_level ), students!inner ( id, first_name, last_name, student_id, year_level, section, profile_picture_url, created_at, courses ( id, code, name ), majors ( id, code, name ) )";

interface PioneerMemberRow {
  id: string;
  academic_year: string | null;
  organization_roles: { name: string; hierarchy_level: number } | null;
  students: RosterSeatStudent | null;
}

function toPioneerRecord(row: PioneerMemberRow): PioneerRecord | null {
  const student = row.students;
  if (!student) return null;

  return {
    id: row.id,
    position: row.organization_roles?.name ?? "",
    academicYear: row.academic_year ?? "",
    firstName: student.first_name,
    lastName: student.last_name,
    studentId: student.student_id ?? null,
    photoUrl: student.profile_picture_url ?? null,
    yearLevel: formatYearLevel(student.year_level),
    section: student.section ?? null,
    course: student.courses?.name ?? student.courses?.code ?? "—",
    courseCode: student.courses?.code ?? null,
    major: student.majors?.name ?? null,
    majorCode: student.majors?.code ?? null,
    enrolledAt: student.created_at ?? null,
  };
}

/**
 * The Pioneer Corps register: active `pioneers` memberships for one academic
 * year, joined to the student roster. `/pioneers` is a public route while
 * `students` is not anon-readable, so it is read server-side with the service
 * client and narrowed to non-contact columns.
 */
export async function getPioneerCorps(
  academicYears: string[] = academicYearAliases(),
): Promise<QueryResult<PioneerRecord[]>> {
  const supabase = createAdminClient();

  const { data: organization, error: organizationError } = await supabase
    .from("organizations")
    .select("id")
    .eq("slug", ORGANIZATION_SLUGS.PIONEER)
    .maybeSingle();

  if (organizationError || !organization) {
    console.error(
      "Error fetching the pioneer organization:",
      organizationError?.message ?? "not found",
    );
    return { success: false, data: [] };
  }

  const { data, error } = await supabase
    .from("organization_members")
    .select(PIONEER_MEMBER_SELECT)
    .eq("organization_id", organization.id)
    .eq("is_active", true)
    .in("academic_year", academicYears);

  if (error) {
    console.error("Error fetching the pioneer corps:", error.message);
    return { success: false, data: [] };
  }

  // The untyped admin client widens embedded relations to arrays; PostgREST
  // returns a single object per `organization_roles` / `students` embed.
  const rows = (data ?? []) as unknown as PioneerMemberRow[];

  // Roster rank first (Governor above Member), then the class roll.
  const records = rows
    .slice()
    .sort(
      (a, b) =>
        (a.organization_roles?.hierarchy_level ?? 99) -
          (b.organization_roles?.hierarchy_level ?? 99) ||
        (a.students?.last_name ?? "").localeCompare(
          b.students?.last_name ?? "",
        ),
    )
    .map(toPioneerRecord)
    .filter((record): record is PioneerRecord => record !== null);

  return { success: true, data: records };
}
