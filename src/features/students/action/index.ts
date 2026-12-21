"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { ROUTES } from "@/utils/constants/routes";
import { ROLES } from "@/utils/constants/roles";
import { deleteStorageFileAction } from "@/actions/image";
import { getAuthorizedAdmin, getAuthenticatedUser, getAuthorizedUser } from "@/actions";
import { runMutation } from "@/actions/mutation";
import {
  AppointTechForgeData,
  AppointTechForgeSchema,
  PromoteToPioneerData,
  PromoteToPioneerSchema,
  RegisterStudentData,
  RegisterStudentSchema,
  RevokeSeatSchema,
  StudentFormData,
  StudentSchema,
  UpdateStudentSchema,
} from "../schema/student";
import { StudentSubmitPayload, StudentSeatInput } from "../types";
import { ORGANIZATION_SLUGS } from "../constants/seats";
import { planSeatCorrections } from "../utils/seat-placement";
import { getErrorMessage } from "@/utils/errors";
import { academicYearAliases } from "@/utils/formatters";
import { registerUserWithRole, unregisterUser } from "@/actions/auth/register";
import type { ActionResult } from "@/types/action";
import { getStudentDirectoryExport } from "./queries";
import { studentDirectoryToCsv } from "../utils/directory-export";

/**
 * Students are managed by Admins and Pioneers (role_id 0 and 3) — a narrower
 * set than the default Admin/Faculty gate, so the roles are passed explicitly.
 */
const getAuthorizedStudentManager = () => getAuthorizedUser([ROLES.ADMIN, ROLES.PIONEER]);

export async function exportStudentDirectoryCsvAction(): Promise<string> {
  const authorized = await getAuthorizedStudentManager();
  if (!authorized) throw new Error("Unauthorized.");

  const result = await getStudentDirectoryExport();
  if (!result.success) throw new Error(result.error.message);
  return studentDirectoryToCsv(result.data);
}

export async function registerStudentAction(
  values: RegisterStudentData,
): Promise<ActionResult> {
  const authorized = await getAuthorizedStudentManager();
  if (!authorized) return { success: false, message: "Unauthorized." };

  const validatedFields = RegisterStudentSchema.safeParse(values);
  if (!validatedFields.success) {
    return { success: false, message: "Invalid form data." };
  }

  const data = validatedFields.data;
  return registerUserWithRole({
    email: data.email,
    roleId: ROLES.STUDENT,
    revalidatePath: ROUTES.STUDENTS,
  });
}

/** Resolves a desk's `organizations.id` from its slug. */
async function getOrganizationId(
  admin: ReturnType<typeof createAdminClient>,
  slug: string,
) {
  const { data, error } = await admin
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/** Resolves the seat a desk offers by its printed name. */
async function getSeatRoleId(
  admin: ReturnType<typeof createAdminClient>,
  organizationId: number,
  position: string,
) {
  const { data, error } = await admin
    .from("organization_roles")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("name", position)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

async function getActiveMemberId(
  admin: ReturnType<typeof createAdminClient>,
  studentId: string,
  organizationId: number,
  seat: { academicYear?: string; wholeStay?: boolean },
) {
  const base = () =>
    admin
      .from("organization_members")
      .select("id")
      .eq("student_id", studentId)
      .eq("organization_id", organizationId)
      .eq("is_active", true);

  const { data, error } = seat.wholeStay
    ? await base().is("academic_year", null).maybeSingle()
    : await base().eq("academic_year", seat.academicYear ?? "").maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

async function countActiveMembers(
  admin: ReturnType<typeof createAdminClient>,
  studentId: string,
  organizationId: number,
  academicYears?: string[],
) {
  let query = admin
    .from("organization_members")
    .select("id", { count: "exact", head: true })
    .eq("student_id", studentId)
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  if (academicYears) query = query.in("academic_year", academicYears);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

/**
 * Recomputes `profiles.role_id` from the seats a student actually holds.
 * A Pioneer seat outranks a Tech Forge seat; no seat means a plain student.
 */
async function syncStudentRole(
  admin: ReturnType<typeof createAdminClient>,
  studentId: string,
) {
  const [pioneerId, forgeId] = await Promise.all([
    getOrganizationId(admin, ORGANIZATION_SLUGS.PIONEER),
    getOrganizationId(admin, ORGANIZATION_SLUGS.TECH_FORGE),
  ]);

  const [pioneerSeats, forgeSeats] = await Promise.all([
    pioneerId
      ? countActiveMembers(admin, studentId, pioneerId, academicYearAliases())
      : Promise.resolve(0),
    forgeId
      ? countActiveMembers(admin, studentId, forgeId)
      : Promise.resolve(0),
  ]);

  const roleId =
    pioneerSeats > 0
      ? ROLES.PIONEER
      : forgeSeats > 0
        ? ROLES.TECH_FORGE
        : ROLES.STUDENT;

  const { error } = await admin
    .from("profiles")
    .update({ role_id: roleId })
    .eq("id", studentId);
  if (error) throw error;

  return roleId;
}

/** Resolves a desk and the seat it offers by name, or throws readable copy. */
async function resolveSeat(
  admin: ReturnType<typeof createAdminClient>,
  slug: string,
  deskLabel: string,
  position: string,
) {
  const organizationId = await getOrganizationId(admin, slug);
  if (!organizationId) throw new Error(`The ${deskLabel} desk is missing.`);

  const roleId = await getSeatRoleId(admin, organizationId, position);
  if (!roleId) throw new Error(`"${position}" is not a ${deskLabel} seat.`);

  return { organizationId, roleId };
}

/**
 * One active seat per student per desk term: correct the row they already hold
 * for that term, or open a new one. `academicYear: null` means a whole-stay
 * membership (Tech Forge).
 */
async function writeOrgSeat(
  admin: ReturnType<typeof createAdminClient>,
  seat: {
    studentId: string;
    organizationId: number;
    roleId: number;
    academicYear: string | null;
    userId: string;
    /** Copy for the unique-index clash, which only a race can reach. */
    conflictMessage: string;
  },
) {
  const existingMemberId = await getActiveMemberId(
    admin,
    seat.studentId,
    seat.organizationId,
    seat.academicYear === null
      ? { wholeStay: true }
      : { academicYear: seat.academicYear },
  );

  if (existingMemberId) {
    const { error } = await admin
      .from("organization_members")
      .update({ role_id: seat.roleId, updated_by: seat.userId })
      .eq("id", existingMemberId);
    if (error) throw error;
    return;
  }

  // The find-or-insert lookup above closes the normal path, so a unique clash
  // here means two appointments raced; answer with the desk's copy rather than
  // the raw constraint name.
  const { error } = await admin.from("organization_members").insert({
    student_id: seat.studentId,
    organization_id: seat.organizationId,
    role_id: seat.roleId,
    academic_year: seat.academicYear,
    created_by: seat.userId,
    updated_by: seat.userId,
  });
  if (error) {
    if (error.code === "23505") throw new Error(seat.conflictMessage);
    throw error;
  }
}

export async function promoteToPioneerAction(values: PromoteToPioneerData) {
  return runMutation({
    values,
    schema: PromoteToPioneerSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.STUDENTS, ROUTES.PIONEERS],
    successMessage: "Student registered as Pioneer.",
    failureMessage: "Failed to register student as Pioneer.",
    unauthorizedMessage: "Only Admins can register Pioneers.",
    execute: async (data, { userId }) => {
      const admin = createAdminClient();
      const { organizationId, roleId } = await resolveSeat(
        admin,
        ORGANIZATION_SLUGS.PIONEER,
        "Pioneer",
        data.position,
      );

      await writeOrgSeat(admin, {
        studentId: data.id,
        organizationId,
        roleId,
        academicYear: data.academicYear,
        userId,
        conflictMessage: `That student already holds a Pioneer seat for ${data.academicYear}.`,
      });

      await syncStudentRole(admin, data.id);
      return { error: null };
    },
  });
}

export async function revokePioneerAction(id: string) {
  return runMutation({
    values: { id },
    schema: RevokeSeatSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.STUDENTS, ROUTES.PIONEERS],
    successMessage: "Pioneer status revoked.",
    failureMessage: "Failed to revoke Pioneer status.",
    unauthorizedMessage: "Only Admins can revoke Pioneer status.",
    execute: async ({ id: studentId }) => {
      const admin = createAdminClient();
      const organizationId = await getOrganizationId(
        admin,
        ORGANIZATION_SLUGS.PIONEER,
      );

      if (organizationId) {
        // Only the current term's seat is revoked; earlier terms stay on file.
        const { error } = await admin
          .from("organization_members")
          .delete()
          .eq("student_id", studentId)
          .eq("organization_id", organizationId)
          .in("academic_year", academicYearAliases());
        if (error) throw error;
      }

      await syncStudentRole(admin, studentId);
      return { error: null };
    },
  });
}

export async function appointTechForgeAction(values: AppointTechForgeData) {
  return runMutation({
    values,
    schema: AppointTechForgeSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.STUDENTS],
    successMessage: "Student appointed to Tech Forge.",
    failureMessage: "Failed to appoint Tech Forge member.",
    unauthorizedMessage: "Only Admins can appoint Tech Forge members.",
    execute: async (data, { userId }) => {
      const admin = createAdminClient();
      const { organizationId, roleId } = await resolveSeat(
        admin,
        ORGANIZATION_SLUGS.TECH_FORGE,
        "Tech Forge",
        data.position,
      );

      // Membership runs for the whole college stay: one row, no academic year.
      await writeOrgSeat(admin, {
        studentId: data.id,
        organizationId,
        roleId,
        academicYear: null,
        userId,
        conflictMessage: "That student is already a Tech Forge member.",
      });

      await syncStudentRole(admin, data.id);
      return { error: null };
    },
  });
}

export async function revokeTechForgeAction(id: string) {
  return runMutation({
    values: { id },
    schema: RevokeSeatSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.STUDENTS],
    successMessage: "Tech Forge membership revoked.",
    failureMessage: "Failed to revoke Tech Forge membership.",
    unauthorizedMessage: "Only Admins can revoke Tech Forge membership.",
    execute: async ({ id: studentId }) => {
      const admin = createAdminClient();
      const organizationId = await getOrganizationId(
        admin,
        ORGANIZATION_SLUGS.TECH_FORGE,
      );

      if (organizationId) {
        const { error } = await admin
          .from("organization_members")
          .delete()
          .eq("student_id", studentId)
          .eq("organization_id", organizationId);
        if (error) throw error;
      }

      await syncStudentRole(admin, studentId);
      return { error: null };
    },
  });
}

export async function studentSetupAction(values: StudentFormData) {
  return runMutation({
    values,
    schema: StudentSchema,
    authorize: getAuthenticatedUser,
    revalidate: [ROUTES.STUDENT_SETUP],
    successMessage: "Student profile setup completed successfully!",
    failureMessage: "An unexpected database error occurred.",
    execute: (data, { supabase, userId }) =>
      supabase.from("students").insert({
        id: userId,
        student_id: data.studentId,
        first_name: data.firstName,
        last_name: data.lastName,
        course_id: data.courseId,
        major_id: data.majorId || null,
        year_level: data.yearLevel,
        section: data.section,
        contact_number: data.contactNumber ?? null,
        profile_picture_url: data.profilePictureUrl ?? null,
      }),
  });
}

/**
 * Seat placement edits an existing membership only — membership is granted by
 * the appoint actions. Writes run through the service client because the org
 * tables only accept admin writes, and the guard is re-checked here.
 */
async function updateSeatPlacement(
  data: StudentSeatInput & { id: string },
  userId: string,
) {
  const admin = await getAuthorizedUser([ROLES.ADMIN]);
  if (!admin) return;

  const supabaseAdmin = createAdminClient();
  const placements = planSeatCorrections(data);

  for (const placement of placements) {
    const { roleId } = await resolveSeat(
      supabaseAdmin,
      placement.slug,
      placement.deskLabel,
      placement.position,
    );

    const { error } = await supabaseAdmin
      .from("organization_members")
      .update({
        role_id: roleId,
        ...(placement.academicYear
          ? { academic_year: placement.academicYear }
          : {}),
        updated_by: userId,
      })
      .eq("id", placement.seatId)
      .eq("student_id", data.id);
    if (error) throw error;
  }
}

export async function updateStudentAction(values: StudentSubmitPayload) {
  return runMutation({
    values,
    schema: UpdateStudentSchema,
    authorize: getAuthorizedStudentManager,
    revalidate: [ROUTES.STUDENTS, ROUTES.PIONEERS],
    successMessage: "Student profile updated successfully.",
    failureMessage: "An unexpected database error occurred.",
    conflictMessage:
      "That student number or RFID card is already linked to another student.",
    execute: async (data, { supabase, userId }) => {
      const { error } = await supabase
        .from("students")
        .update({
          student_id: data.studentId,
          first_name: data.firstName,
          last_name: data.lastName,
          course_id: data.courseId,
          major_id: data.majorId || null,
          year_level: data.yearLevel,
          section: data.section,
          contact_number: data.contactNumber ?? null,
          profile_picture_url: data.profilePictureUrl ?? null,
          rfid_uid: data.rfidUid ? data.rfidUid.trim() : null,
          updated_by: userId,
        })
        .eq("id", data.id);

      if (error) return { error };

      await updateSeatPlacement(data, userId);
      return { error: null };
    },
  });
}

export async function linkStudentRfidAction(
  studentId: string,
  rfidUid: string,
): Promise<ActionResult> {
  const authorized = await getAuthorizedStudentManager();
  if (!authorized) return { success: false, message: "Unauthorized." };

  const trimmed = rfidUid.trim();
  if (!trimmed) return { success: false, message: "RFID UID is required." };

  const supabase = await createClient();

  try {
    const { error } = await supabase
      .from("students")
      .update({ rfid_uid: trimmed, updated_by: authorized.user.id })
      .eq("id", studentId);

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          message: "That RFID card is already linked to another student.",
        };
      }
      throw error;
    }

    revalidatePath(ROUTES.STUDENTS);
    return { success: true, message: "RFID card linked successfully." };
  } catch (error) {
    return {
      success: false,
      message: getErrorMessage(error, "Failed to link RFID card."),
    };
  }
}

export async function deleteStudentAction(id: string): Promise<ActionResult> {
  const authorized = await getAuthorizedStudentManager();
  if (!authorized) return { success: false, message: "Unauthorized." };

  if (authorized.user.id === id) {
    return {
      success: false,
      message: "You cannot delete your own account from here.",
    };
  }

  const supabase = await createClient();

  try {
    const { data: studentRow } = await supabase
      .from("students")
      .select("profile_picture_url")
      .eq("id", id)
      .single();

    if (studentRow?.profile_picture_url) {
      const storageResult = await deleteStorageFileAction(
        studentRow.profile_picture_url,
        "avatar-images",
      );
      if (!storageResult.success) {
        console.error("Storage deletion failed:", storageResult.message);
      }
    }

    const { error: studentError } = await supabase
      .from("students")
      .delete()
      .eq("id", id);
    if (studentError) throw studentError;

    await unregisterUser(id);

    revalidatePath(ROUTES.STUDENTS);
    return { success: true, message: "Student successfully deleted." };
  } catch (error) {
    console.error("Deletion Failed:", error);
    return {
      success: false,
      message: getErrorMessage(error, "An unexpected error occurred."),
    };
  }
}
