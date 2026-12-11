"use server";

import { runMutation } from "@/actions/mutation";
import { getAuthorizedAdmin } from "@/actions";
import {
  CreateClassSectionData,
  CreateClassSectionSchema,
  CreateStudentEnrollmentData,
  CreateStudentEnrollmentSchema,
  CreateSubjectAssignmentData,
  CreateSubjectAssignmentSchema,
  CreateSubjectData,
  CreateSubjectSchema,
  DeleteByIdSchema,
  UpdateClassSectionData,
  UpdateClassSectionSchema,
  UpdateStudentEnrollmentData,
  UpdateStudentEnrollmentSchema,
  UpdateSubjectAssignmentData,
  UpdateSubjectAssignmentSchema,
  UpdateSubjectData,
  UpdateSubjectSchema,
} from "../schema/schedule";

const REVALIDATE = ["/schedule"];

/** ── Subjects ──────────────────────────────────────────────────────── */

export async function createSubjectAction(values: CreateSubjectData) {
  return runMutation<typeof CreateSubjectSchema, { subjectId: string }>({
    values,
    schema: CreateSubjectSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { data: inserted, error } = await ctx.supabase
        .from("subjects")
        .insert({
          code: data.code,
          name: data.name,
          units: data.units,
        })
        .select("id")
        .single();
      return { error, extra: inserted ? { subjectId: inserted.id } : undefined };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject created.",
    conflictMessage: "A subject with that code already exists.",
    unauthorizedMessage: "Only admins can create subjects.",
  });
}

export async function updateSubjectAction(values: UpdateSubjectData) {
  return runMutation<typeof UpdateSubjectSchema>({
    values,
    schema: UpdateSubjectSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase
        .from("subjects")
        .update({
          code: data.code,
          name: data.name,
          units: data.units,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject updated.",
    conflictMessage: "A subject with that code already exists.",
    unauthorizedMessage: "Only admins can update subjects.",
  });
}

export async function deleteSubjectAction(subjectId: string) {
  return runMutation<typeof DeleteByIdSchema, never>({
    values: {},
    schema: DeleteByIdSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject deleted.",
    unauthorizedMessage: "Only admins can delete subjects.",
  });
}

/** ── Class sections ────────────────────────────────────────────────── */

export async function createClassSectionAction(values: CreateClassSectionData) {
  return runMutation<typeof CreateClassSectionSchema, { sectionId: string }>({
    values,
    schema: CreateClassSectionSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { data: inserted, error } = await ctx.supabase
        .from("class_sections")
        .insert({
          course_id: data.courseId || null,
          major_id: data.majorId || null,
          year_level: data.yearLevel,
          section: data.section,
          adviser_id: data.adviserId || null,
          academic_year: data.academicYear,
        })
        .select("id")
        .single();
      return { error, extra: inserted ? { sectionId: inserted.id } : undefined };
    },
    revalidate: REVALIDATE,
    successMessage: "Class section created.",
    conflictMessage: "That class section already exists for this term.",
    unauthorizedMessage: "Only admins can manage class sections.",
  });
}

export async function updateClassSectionAction(values: UpdateClassSectionData) {
  return runMutation<typeof UpdateClassSectionSchema>({
    values,
    schema: UpdateClassSectionSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { id, ...updates } = data;
      const { error } = await ctx.supabase
        .from("class_sections")
        .update({
          course_id: updates.courseId || null,
          major_id: updates.majorId || null,
          year_level: updates.yearLevel,
          section: updates.section,
          adviser_id: updates.adviserId || null,
          academic_year: updates.academicYear,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Class section updated.",
    conflictMessage: "That class section already exists for this term.",
    unauthorizedMessage: "Only admins can manage class sections.",
  });
}

export async function deleteClassSectionAction(sectionId: string) {
  return runMutation<typeof DeleteByIdSchema, never>({
    values: {},
    schema: DeleteByIdSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("class_sections")
        .delete()
        .eq("id", sectionId);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Class section deleted.",
    unauthorizedMessage: "Only admins can manage class sections.",
  });
}

/** ── Class subject assignments ─────────────────────────────────────── */

export async function createSubjectAssignmentAction(
  values: CreateSubjectAssignmentData,
) {
  return runMutation<
    typeof CreateSubjectAssignmentSchema,
    { insertedCount: number }
  >({
    values,
    schema: CreateSubjectAssignmentSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const rows = data.slots.map((slot) => ({
        class_section_id: data.classSectionId,
        subject_id: data.subjectId,
        teacher_id: data.teacherId || null,
        day_of_week: slot.dayOfWeek,
        start_time: slot.startTime,
        end_time: slot.endTime,
        subject_type: slot.subjectType,
        room: slot.room?.trim() || null,
      }));

      const { data: inserted, error } = await ctx.supabase
        .from("class_subject_assignments")
        .insert(rows)
        .select("id");

      if (error) return { error };

      return {
        error: null,
        extra: { insertedCount: inserted?.length ?? rows.length },
      };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject assigned to the class.",
    conflictMessage: "That subject is already on this class at that time.",
    unauthorizedMessage: "Only admins can manage class subject assignments.",
  });
}

export async function updateSubjectAssignmentAction(
  values: UpdateSubjectAssignmentData,
) {
  return runMutation<typeof UpdateSubjectAssignmentSchema>({
    values,
    schema: UpdateSubjectAssignmentSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase
        .from("class_subject_assignments")
        .update({
          class_section_id: data.classSectionId,
          subject_id: data.subjectId,
          teacher_id: data.teacherId || null,
          day_of_week: data.dayOfWeek,
          start_time: data.startTime,
          end_time: data.endTime,
          subject_type: data.subjectType,
          room: data.room?.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject assignment updated.",
    conflictMessage: "That subject is already on this class at that time.",
    unauthorizedMessage: "Only admins can manage class subject assignments.",
  });
}

export async function deleteSubjectAssignmentAction(assignmentId: string) {
  return runMutation<typeof DeleteByIdSchema, never>({
    values: {},
    schema: DeleteByIdSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("class_subject_assignments")
        .delete()
        .eq("id", assignmentId);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Subject assignment removed.",
    unauthorizedMessage: "Only admins can manage class subject assignments.",
  });
}

/** ── Student subject enrollments ───────────────────────────────────── */

export async function createStudentEnrollmentAction(
  values: CreateStudentEnrollmentData,
) {
  return runMutation<typeof CreateStudentEnrollmentSchema, { enrollmentId: string }>({
    values,
    schema: CreateStudentEnrollmentSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { data: inserted, error } = await ctx.supabase
        .from("student_subject_enrollments")
        .insert({
          student_id: data.studentId,
          subject_id: data.subjectId,
          class_section_id: data.classSectionId || null,
          enrollment_type: data.enrollmentType,
          academic_year: data.academicYear,
          is_active: data.enrollmentType !== "dropped",
        })
        .select("id")
        .single();
      return {
        error,
        extra: inserted ? { enrollmentId: inserted.id } : undefined,
      };
    },
    revalidate: REVALIDATE,
    successMessage: "Student subject enrollment saved.",
    conflictMessage:
      "That student already has an exception for this subject this term.",
    unauthorizedMessage: "Only admins can manage student enrollments.",
  });
}

export async function updateStudentEnrollmentAction(
  values: UpdateStudentEnrollmentData,
) {
  return runMutation<typeof UpdateStudentEnrollmentSchema>({
    values,
    schema: UpdateStudentEnrollmentSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase
        .from("student_subject_enrollments")
        .update({
          student_id: data.studentId,
          subject_id: data.subjectId,
          class_section_id: data.classSectionId || null,
          enrollment_type: data.enrollmentType,
          academic_year: data.academicYear,
          is_active: data.isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Student subject enrollment updated.",
    conflictMessage:
      "That student already has an exception for this subject this term.",
    unauthorizedMessage: "Only admins can manage student enrollments.",
  });
}

export async function deleteStudentEnrollmentAction(enrollmentId: string) {
  return runMutation<typeof DeleteByIdSchema, never>({
    values: {},
    schema: DeleteByIdSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("student_subject_enrollments")
        .delete()
        .eq("id", enrollmentId);
      return { error };
    },
    revalidate: REVALIDATE,
    successMessage: "Student subject enrollment removed.",
    unauthorizedMessage: "Only admins can manage student enrollments.",
  });
}
