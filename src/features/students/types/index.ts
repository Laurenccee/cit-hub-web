import type { StudentFormData } from "../schema/student";
import type { ActionResult, UploadActionResult } from "@/types/action";

export interface Course {
  id: string;
  code: string;
  name: string;
}

export interface Major {
  id: string;
  code: string;
  name: string;
}

export interface Student {
  id: string;
  student_id?: string | null;
  first_name: string;
  last_name: string;
  course_id?: string | null;
  major_id?: string | null;
  year_level?: string | null;
  section?: string | null;
  contact_number?: string | null;
  profile_picture_url?: string | null;
  rfid_uid?: string | null;
  created_at?: string;
  updated_at?: string;
  profiles?: { email: string | null; role_id?: number | null } | null;
  courses?: Course | null;
  majors?: Major | null;
  /** Every seat this student holds or held, embedded from `organization_members`. */
  organization_members?: OrganizationMemberRow[] | null;
}

export type RfidStatus = "linked" | "unlinked";

/** Live values rendered in the edit dialog's proof-sheet card. */
export interface StudentPreviewData {
  first_name: string;
  last_name: string;
  student_id?: string | null;
  course?: string | null;
  course_code?: string | null;
  major?: string | null;
  year_level?: string | null;
  section?: string | null;
  contact_number?: string | null;
  rfid_uid?: string | null;
  profile_picture_url?: string | null;
}

export interface DirectoryStudent {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  yearLevel: string;
  studentId: string;
  course: string;
  /** Short course code from public.courses — shown beside the year level */
  courseCode?: string | null;
  /** Display name from public.majors */
  major?: string | null;
  /** Foreign key to public.majors.id */
  majorId?: string | null;
  /** Code from public.majors — drives the major filter */
  majorCode?: string | null;
  rfidStatus: RfidStatus;
  nfcTag?: string | null;
  rfidUid?: string | null;
  rfidNote?: string | null;
  source?: Student | null;
}

/**
 * One row of the public Pioneers register: a seat in the `pioneers` table plus
 * the roster columns it points at. No contact number, email, or card UID,
 * because the desk is readable by signed-out visitors.
 */
export interface PioneerRecord {
  id: string;
  position: string;
  academicYear: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
  photoUrl: string | null;
  yearLevel: string;
  section: string | null;
  course: string;
  courseCode: string | null;
  major: string | null;
  majorCode: string | null;
  enrolledAt: string | null;
}

/** `public.organizations` as embedded through a membership's role. */
export interface OrganizationRef {
  id: number;
  slug: string;
  name: string;
}

/** `public.organization_roles` as embedded on a membership. */
export interface OrganizationRoleRef {
  id: number;
  organization_id: number;
  name: string;
  hierarchy_level?: number;
  organizations?: OrganizationRef | null;
}

/** A `public.organization_members` row as embedded on a student record. */
export interface OrganizationMemberRow {
  id: string;
  student_id: string;
  organization_id: number;
  role_id: number;
  /** School year label for term seats; null for whole-stay memberships. */
  academic_year: string | null;
  is_active: boolean;
  joined_at?: string | null;
  organization_roles?: OrganizationRoleRef | null;
}

/** A seat as the edit dialog and appointment buttons render it. */
export interface SeatPlacement {
  id: string;
  position: string;
  /** Academic year for term seats, null for whole-stay memberships. */
  academicYear: string | null;
  /** Year from `joined_at`, printed as "Member since …". */
  since: string | null;
}

/**
 * The seat fields the edit dialog adds once a student holds a seat. Membership
 * itself is granted by the appoint actions, never by this form.
 */
export interface StudentSeatInput {
  pioneerSeatId?: string;
  pioneerPosition?: string;
  pioneerYear?: string;
  techForgeSeatId?: string;
  techForgePosition?: string;
}

/**
 * Payload `useStudentForm` hands to `submitAction`. It serves both flows: setup
 * (no `id`) and edit (with `id`). The server action re-validates with zod, which
 * is what enforces `id` for updates.
 */
export type StudentSubmitPayload = StudentFormData &
  StudentSeatInput & { id?: string };

export interface UseStudentFormProps {
  student?: Student;
  mode: "setup" | "edit";
  onSuccess?: () => void;
  submitAction: (data: StudentSubmitPayload) => Promise<ActionResult>;
  uploadAvatarAction: (
    formData: FormData,
    oldUrl?: string | null,
  ) => Promise<UploadActionResult>;
}

// ---------------------------------------------------------------------------
// Directory & Component prop types
// ---------------------------------------------------------------------------

/** `"ALL"` or a `public.majors.code` value. */
export type MajorFilter = string;

export interface StudentDirectoryProps {
  directory: StudentDirectoryPage;
  courses: Course[];
  majors: Major[];
}

export interface StudentDirectoryPage {
  students: DirectoryStudent[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  counts: Record<string, number>;
  yearCounts: Record<string, number>;
  rfidCounts: Record<string, number>;
  filters: {
    search: string;
    year: string;
    rfid: string;
    major: MajorFilter;
  };
}

export type StudentDirectoryExportRow = Pick<
  DirectoryStudent,
  | "firstName"
  | "lastName"
  | "yearLevel"
  | "studentId"
  | "course"
  | "major"
  | "rfidStatus"
  | "rfidUid"
>;

export interface DirectoryFiltersProps {
  majors: Major[];
  major: MajorFilter;
  onMajorChange: (value: MajorFilter) => void;
  counts: Record<string, number>;
  yearFilter: string;
  onYearFilterChange: (value: string) => void;
  yearCounts: Record<string, number>;
  rfidFilter: string;
  onRfidFilterChange: (value: string) => void;
  rfidCounts: Record<string, number>;
  onResetPage: () => void;
}

export interface StudentTableRowProps {
  student: DirectoryStudent;
  courses: Course[];
  majors: Major[];
}

export interface DirectoryPaginationProps {
  showingFrom: number;
  showingTo: number;
  total: number;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

