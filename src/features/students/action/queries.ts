import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { academicYearAliases } from "@/utils/formatters";
import { unwrapQueryResult, type QueryResult } from "@/types/action";
import { ORGANIZATION_SLUGS } from "../constants/seats";
import type { Course, Major, Student } from "../types";
import type {
  DirectoryStudent,
  PioneerRecord,
  StudentDirectoryExportRow,
  StudentDirectoryPage,
} from "../types";
import { postgrestContains, postgrestOr } from "@/utils/listing";

const STUDENT_SELECT =
  "id, student_id, first_name, last_name, course_id, major_id, year_level, section, contact_number, profile_picture_url, rfid_uid, created_at, updated_at, profiles ( email, role_id ), courses ( id, code, name ), majors ( id, code, name ), organization_members ( id, student_id, organization_id, role_id, academic_year, is_active, joined_at, organization_roles ( id, name, organization_id, organizations ( id, slug, name ) ) )";

type Client = Awaited<ReturnType<typeof createClient>>;
type AdminClient = ReturnType<typeof createAdminClient>;
type Relation<T> = T | T[] | null;

const STUDENT_DIRECTORY_PAGE_SIZE = 8;

const STUDENT_SEARCH_FIELDS = [
  "first_name",
  "last_name",
  "student_id",
  "rfid_uid",
] as const;
const YEAR_FILTERS = new Set(["1st", "2nd", "3rd", "4th"]);

interface StudentDirectoryOptions {
  search?: string;
  year?: string;
  rfid?: string;
  major?: string;
  page?: number;
}

interface StudentFacetRow {
  year_level: string | null;
  rfid_uid: string | null;
  majors: Relation<{ code: string }>;
}

async function findMatchingIds(
  supabase: Client,
  table: "courses" | "majors",
  term: string,
): Promise<QueryResult<string[]>> {
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .or(postgrestOr([postgrestContains("code", term), postgrestContains("name", term)]));

  if (error) return { success: false, error };
  const rows: Array<{ id: string }> = data;
  return { success: true, data: rows.map((row) => row.id) };
}

async function getStudentDirectoryFacets(
  supabase: Client,
): Promise<QueryResult<Pick<StudentDirectoryPage, "counts" | "yearCounts" | "rfidCounts">>> {
  const { data, error } = await supabase
    .from("students")
    .select("year_level, rfid_uid, majors ( code )");

  if (error) {
    console.error("Error fetching student directory facets:", error.message);
    return { success: false, error };
  }

  const rows: StudentFacetRow[] = data;
  const counts: Record<string, number> = { ALL: rows.length };
  const yearCounts: Record<string, number> = { all: rows.length };
  const rfidCounts: Record<string, number> = { all: rows.length, linked: 0, unlinked: 0 };

  for (const row of rows) {
    const major = firstRelation(row.majors)?.code;
    if (major) counts[major] = (counts[major] ?? 0) + 1;

    const year = (row.year_level ?? "").trim().toLowerCase().slice(0, 3);
    if (YEAR_FILTERS.has(year)) yearCounts[year] = (yearCounts[year] ?? 0) + 1;

    const rfidStatus = row.rfid_uid ? "linked" : "unlinked";
    rfidCounts[rfidStatus] = (rfidCounts[rfidStatus] ?? 0) + 1;
  }

  return { success: true, data: { counts, yearCounts, rfidCounts } };
}

async function getSearchRelationIds(
  supabase: Client,
  terms: string[],
): Promise<QueryResult<Array<{ courses: string[]; majors: string[] }>>> {
  const result = await Promise.all(
    terms.map(async (term) => {
      const [courses, majors] = await Promise.all([
        findMatchingIds(supabase, "courses", term),
        findMatchingIds(supabase, "majors", term),
      ]);
      if (!courses.success) return courses;
      if (!majors.success) return majors;
      return { success: true as const, data: { courses: courses.data, majors: majors.data } };
    }),
  );
  const failure = result.find((item) => !item.success);
  if (failure && !failure.success) return failure;
  return {
    success: true,
    data: result.map((item) => (item.success ? item.data : { courses: [], majors: [] })),
  };
}

export async function getStudentDirectoryPage(
  options: StudentDirectoryOptions = {},
): Promise<QueryResult<StudentDirectoryPage>> {
  const supabase = await createClient();
  const activeMajor =
    options.major && options.major !== "ALL" ? options.major : undefined;
  const search = (options.search ?? "").trim().slice(0, 100);
  const terms = search
    .replace(/^nfc-/i, "")
    .split(/\s+/)
    .filter(Boolean);

  const [facetsResult, relationIdsResult, majorResult] = await Promise.all([
    getStudentDirectoryFacets(supabase),
    getSearchRelationIds(supabase, terms),
    activeMajor
      ? supabase.from("majors").select("id").eq("code", activeMajor).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (!facetsResult.success) return facetsResult;
  if (!relationIdsResult.success) {
    console.error("Error finding student directory search matches:", relationIdsResult.error.message);
    return relationIdsResult;
  }
  if (majorResult.error) {
    console.error("Error resolving student directory major:", majorResult.error.message);
    return { success: false, error: majorResult.error };
  }

  const pageSize = STUDENT_DIRECTORY_PAGE_SIZE;
  const requestedPage = Math.max(1, Math.floor(options.page ?? 1));
  const noSuchMajor = Boolean(activeMajor && !majorResult.data);
  const baseQuery = () => {
    let query = supabase
      .from("students")
      .select(STUDENT_SELECT, { count: "exact" })
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true })
      .order("id", { ascending: true });

    if (options.year && YEAR_FILTERS.has(options.year)) {
      query = query.ilike("year_level", `${options.year}%`);
    }
    if (options.rfid === "linked") query = query.not("rfid_uid", "is", null);
    if (options.rfid === "unlinked") query = query.is("rfid_uid", null);
    if (activeMajor && majorResult.data) {
      query = query.eq("major_id", majorResult.data.id);
    }

    const matchingIds = relationIdsResult.data;
    terms.forEach((term, index) => {
      const clauses = STUDENT_SEARCH_FIELDS.map((field) =>
        postgrestContains(field, term),
      );
      if (/^nfc-/i.test(search)) {
        clauses.push(postgrestContains("rfid_uid", search.replace(/^nfc-/i, "")));
      }
      for (const id of matchingIds[index].courses) clauses.push(`course_id.eq.${id}`);
      for (const id of matchingIds[index].majors) clauses.push(`major_id.eq.${id}`);
      query = query.or(postgrestOr(clauses));
    });

    return query;
  };

  if (noSuchMajor) {
    return {
      success: true,
      data: {
        students: [],
        total: 0,
        page: 1,
        pageCount: 1,
        pageSize,
        filters: {
          search,
          year: options.year ?? "all",
          rfid: options.rfid ?? "all",
          major: activeMajor ?? "ALL",
        },
        ...facetsResult.data,
      },
    };
  }

  const loadPage = (page: number) =>
    baseQuery().range((page - 1) * pageSize, page * pageSize - 1);
  const initialPage = await loadPage(requestedPage);
  if (initialPage.error) {
    console.error("Error fetching student directory page:", initialPage.error.message);
    return { success: false, error: initialPage.error };
  }
  if (initialPage.count === null) {
    return {
      success: false,
      error: { message: "Student directory count was not returned." },
    };
  }

  const total = initialPage.count;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  let data = initialPage.data;
  if (page !== requestedPage) {
    const clampedPage = await loadPage(page);
    if (clampedPage.error) {
      console.error("Error fetching clamped student directory page:", clampedPage.error.message);
      return { success: false, error: clampedPage.error };
    }
    data = clampedPage.data;
  }

  if (!data) {
    return {
      success: false,
      error: { message: "Student directory rows were not returned." },
    };
  }

  const rows: StudentRow[] = data;
  return {
    success: true,
    data: {
      students: rows.map(toStudent).map(toDirectoryStudent),
      total,
      page,
      pageCount,
      pageSize,
      filters: {
        search,
        year: options.year ?? "all",
        rfid: options.rfid ?? "all",
        major: activeMajor ?? "ALL",
      },
      ...facetsResult.data,
    },
  };
}

interface StudentRow {
  id: string;
  student_id: string | null;
  first_name: string;
  last_name: string;
  course_id: string | null;
  major_id: string | null;
  year_level: string | null;
  section: string | null;
  contact_number: string | null;
  profile_picture_url: string | null;
  rfid_uid: string | null;
  created_at: string;
  updated_at: string;
  profiles: Relation<{ email: string | null; role_id: number | null }>;
  courses: Relation<Course>;
  majors: Relation<Major>;
  organization_members: Array<{
    id: string;
    student_id: string;
    organization_id: number;
    role_id: number;
    academic_year: string | null;
    is_active: boolean;
    joined_at: string;
    organization_roles: Relation<{
      id: number;
      name: string;
      organization_id: number;
      organizations: Relation<{ id: number; slug: string; name: string }>;
    }>;
  }> | null;
}

function firstRelation<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function toStudent(row: StudentRow): Student {
  return {
    id: row.id,
    student_id: row.student_id,
    first_name: row.first_name,
    last_name: row.last_name,
    course_id: row.course_id,
    major_id: row.major_id,
    year_level: row.year_level,
    section: row.section,
    contact_number: row.contact_number,
    profile_picture_url: row.profile_picture_url,
    rfid_uid: row.rfid_uid,
    created_at: row.created_at,
    updated_at: row.updated_at,
    profiles: firstRelation(row.profiles),
    courses: firstRelation(row.courses),
    majors: firstRelation(row.majors),
    organization_members:
      row.organization_members?.map((member) => {
        const role = firstRelation(member.organization_roles);
        return {
          ...member,
          organization_roles: role
            ? {
                ...role,
                organizations: firstRelation(role.organizations),
              }
            : null,
        };
      }) ?? null,
  };
}

export async function getStudentDirectoryExport(): Promise<QueryResult<StudentDirectoryExportRow[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .select("first_name, last_name, student_id, year_level, rfid_uid, courses ( code, name ), majors ( id, code, name )")
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true });

  if (error) {
    console.error("Error exporting the student directory:", error.message);
    return { success: false, error };
  }

  const rows: Array<{
    first_name: string;
    last_name: string;
    student_id: string | null;
    year_level: string | null;
    rfid_uid: string | null;
    courses: Relation<Pick<Course, "code" | "name">>;
    majors: Relation<Major>;
  }> = data;

  return {
    success: true,
    data: rows.map((row) => {
      const course = firstRelation(row.courses);
      const major = firstRelation(row.majors);
      return {
        firstName: row.first_name,
        lastName: row.last_name,
        yearLevel: formatYearLevel(row.year_level),
        studentId: row.student_id ?? "—",
        course: course?.name ?? course?.code ?? "—",
        major: major?.name ?? null,
        ...toRfidFields(row.rfid_uid),
      };
    }),
  };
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
    return { success: false, error };
  }

  return { success: true, data };
}

async function getMajors(): Promise<QueryResult<Major[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("majors")
    .select("id, code, name")
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching majors:", error.message);
    return { success: false, error };
  }

  return { success: true, data };
}

export async function getStudentsPageData() {
  const [coursesResult, majorsResult] = await Promise.all([
    getCourses(),
    getMajors(),
  ]);

  return {
    courses: unwrapQueryResult(coursesResult),
    majors: unwrapQueryResult(majorsResult),
  };
}

/**
 * A Pioneer membership plus the roster columns the public desk may render.
 * The role embed carries the seat name and its roster rank.
 */
const PIONEER_MEMBER_SELECT =
  "id, academic_year, organization_roles!inner ( name, hierarchy_level ), students!inner ( id, first_name, last_name, student_id, year_level, section, profile_picture_url, created_at, courses ( id, code, name ), majors ( id, code, name ) )";

function pioneerMemberQuery(admin: AdminClient) {
  return admin.from("organization_members").select(PIONEER_MEMBER_SELECT);
}

interface PioneerMemberRow {
  id: string;
  academic_year: string | null;
  organization_roles: Relation<{ name: string; hierarchy_level: number }>;
  students: Relation<{
    id: string;
    first_name: string;
    last_name: string;
    student_id: string | null;
    year_level: string | null;
    section: string | null;
    profile_picture_url: string | null;
    created_at: string;
    courses: Relation<Course>;
    majors: Relation<Major>;
  }>;
}

function toPioneerRecord(row: PioneerMemberRow): PioneerRecord | null {
  const student = firstRelation(row.students);
  const role = firstRelation(row.organization_roles);
  if (!student) return null;

  return {
    id: row.id,
    position: role?.name ?? "",
    academicYear: row.academic_year ?? "",
    firstName: student.first_name,
    lastName: student.last_name,
    studentId: student.student_id ?? null,
    photoUrl: student.profile_picture_url ?? null,
    yearLevel: formatYearLevel(student.year_level),
    section: student.section ?? null,
    course:
      firstRelation(student.courses)?.name ??
      firstRelation(student.courses)?.code ??
      "—",
    courseCode: firstRelation(student.courses)?.code ?? null,
    major: firstRelation(student.majors)?.name ?? null,
    majorCode: firstRelation(student.majors)?.code ?? null,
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

  if (organizationError) {
    console.error(
      "Error fetching the pioneer organization:",
      organizationError.message,
    );
    return { success: false, error: organizationError };
  }
  if (!organization) return { success: true, data: [] };

  const { data, error } = await pioneerMemberQuery(supabase)
    .eq("organization_id", organization.id)
    .eq("is_active", true)
    .in("academic_year", academicYears);

  if (error) {
    console.error("Error fetching the pioneer corps:", error.message);
    return { success: false, error };
  }

  // Roster rank first (Governor above Member), then the class roll.
  const rows: PioneerMemberRow[] = data;
  const records = rows
    .slice()
    .sort(
      (a, b) => {
        const roleOrder =
          (firstRelation(a.organization_roles)?.hierarchy_level ?? 99) -
          (firstRelation(b.organization_roles)?.hierarchy_level ?? 99);
        const lastNameOrder = (
          firstRelation(a.students)?.last_name ?? ""
        ).localeCompare(firstRelation(b.students)?.last_name ?? "");
        return roleOrder || lastNameOrder;
      },
    )
    .map(toPioneerRecord)
    .filter((record): record is PioneerRecord => record !== null);

  return { success: true, data: records };
}
