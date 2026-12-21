import type { createAdminClient } from "@/lib/supabase/admin";
import type { DeskStudent } from "../types";

export const ATTENDEE_SELECT =
  "id, first_name, last_name, student_id, profile_picture_url, year_level, rfid_uid, courses ( code, name ), majors ( code, name )";

type AdminClient = ReturnType<typeof createAdminClient>;

export function attendeeRowsQuery(admin: AdminClient, ids: string[]) {
  return admin.from("students").select(ATTENDEE_SELECT).in("id", ids);
}

interface RawAttendeeRow {
  id: string;
  first_name: string;
  last_name: string;
  student_id: string | null;
  profile_picture_url: string | null;
  year_level: string | null;
  rfid_uid: string | null;
  courses: { code: string; name: string } | null;
  majors: { code: string; name: string } | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isLookupRow(
  value: unknown,
): value is { code: string; name: string } {
  return (
    isRecord(value) &&
    typeof value.code === "string" &&
    typeof value.name === "string"
  );
}

function toRawAttendeeRow(value: unknown): RawAttendeeRow {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.first_name !== "string" ||
    typeof value.last_name !== "string" ||
    !isNullableString(value.student_id) ||
    !isNullableString(value.profile_picture_url) ||
    !isNullableString(value.year_level) ||
    !isNullableString(value.rfid_uid) ||
    (value.courses !== null && !isLookupRow(value.courses)) ||
    (value.majors !== null && !isLookupRow(value.majors))
  ) {
    throw new Error("Invalid attendee data returned by Supabase.");
  }

  return {
    id: value.id,
    first_name: value.first_name,
    last_name: value.last_name,
    student_id: value.student_id,
    profile_picture_url: value.profile_picture_url,
    year_level: value.year_level,
    rfid_uid: value.rfid_uid,
    courses: value.courses,
    majors: value.majors,
  };
}

export function toDeskStudent(value: unknown): DeskStudent {
  const row = toRawAttendeeRow(value);
  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    student_id: row.student_id,
    profile_picture_url: row.profile_picture_url,
    year_level: row.year_level,
    course_code: row.courses?.code ?? null,
    course_name: row.courses?.name ?? null,
    major_code: row.majors?.code ?? null,
    major_name: row.majors?.name ?? null,
  };
}
