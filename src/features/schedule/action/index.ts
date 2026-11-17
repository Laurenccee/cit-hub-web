"use server";

import { runMutation } from "@/actions/mutation";
import { getAuthorizedAdmin } from "@/actions";
import {
  CreateClassScheduleData,
  CreateClassScheduleSchema,
  CreateStudentSubjectOverrideData,
  CreateStudentSubjectOverrideSchema,
  CreateSubjectData,
  CreateSubjectSchema,
  UpdateClassScheduleData,
  UpdateClassScheduleSchema,
  UpdateStudentSubjectOverrideData,
  UpdateStudentSubjectOverrideSchema,
  UpdateSubjectData,
  UpdateSubjectSchema,
} from "../schema/schedule";

/** ── Subjects ──────────────────────────────────────────────────────────── */

export async function createSubjectAction(values: CreateSubjectData) {
  return runMutation<typeof CreateSubjectSchema, { subjectId: string }>({
    values,
    schema: CreateSubjectSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase
        .from("subjects")
        .insert({ code: data.code, name: data.name, units: data.units });
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject created.",
    unauthorizedMessage: "Only admins can create subjects.",
  });
}

export async function updateSubjectAction(values: UpdateSubjectData) {
  return runMutation<typeof UpdateSubjectSchema>({
    values,
    schema: UpdateSubjectSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { id, ...updates } = data;
      const { error } = await ctx.supabase
        .from("subjects")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject updated.",
    unauthorizedMessage: "Only admins can update subjects.",
  });
}

export async function deleteSubjectAction(subjectId: string) {
  return runMutation<typeof CreateSubjectSchema, never>({
    values: {},
    schema: CreateSubjectSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject deleted.",
    unauthorizedMessage: "Only admins can delete subjects.",
  });
}

/** ── Class schedules ─────────────────────────────────────────────────── */

export async function createClassScheduleAction(
  values: CreateClassScheduleData,
) {
  return runMutation<typeof CreateClassScheduleSchema, { scheduleId: string }>({
    values,
    schema: CreateClassScheduleSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase.from("class_schedules").insert({
        course_id: data.courseId || null,
        year_level: data.yearLevel,
        section: data.section,
        major_id: data.majorId || null,
        subject_id: data.subjectId,
        instructor_id: data.instructorId || null,
        day_of_week: data.dayOfWeek,
        start_time: data.startTime,
        end_time: data.endTime,
        room: data.room || null,
        academic_year: data.academicYear,
      });
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Class schedule created.",
    unauthorizedMessage: "Only admins can manage class schedules.",
  });
}

export async function updateClassScheduleAction(values: UpdateClassScheduleData) {
  return runMutation<typeof UpdateClassScheduleSchema>({
    values,
    schema: UpdateClassScheduleSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { id, ...updates } = data;
      const { error } = await ctx.supabase
        .from("class_schedules")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Class schedule updated.",
    unauthorizedMessage: "Only admins can manage class schedules.",
  });
}

export async function deleteClassScheduleAction(scheduleId: string) {
  return runMutation<typeof CreateClassScheduleSchema, never>({
    values: {},
    schema: CreateClassScheduleSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("class_schedules")
        .delete()
        .eq("id", scheduleId);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Class schedule deleted.",
    unauthorizedMessage: "Only admins can manage class schedules.",
  });
}

/** ── Student subject overrides ───────────────────────────────────────── */

export async function createStudentSubjectOverrideAction(
  values: CreateStudentSubjectOverrideData,
) {
  return runMutation<
    typeof CreateStudentSubjectOverrideSchema,
    { overrideId: string }
  >({
    values,
    schema: CreateStudentSubjectOverrideSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { error } = await ctx.supabase
        .from("student_subject_overrides")
        .insert({
          student_id: data.studentId,
          subject_id: data.subjectId,
          class_schedule_id: data.classScheduleId || null,
          academic_year: data.academicYear,
        });
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject override created.",
    unauthorizedMessage: "Only admins can manage subject overrides.",
  });
}

export async function updateStudentSubjectOverrideAction(
  values: UpdateStudentSubjectOverrideData,
) {
  return runMutation<typeof UpdateStudentSubjectOverrideSchema>({
    values,
    schema: UpdateStudentSubjectOverrideSchema,
    authorize: getAuthorizedAdmin,
    execute: async (data, ctx) => {
      const { id, ...updates } = data;
      const { error } = await ctx.supabase
        .from("student_subject_overrides")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject override updated.",
    unauthorizedMessage: "Only admins can manage subject overrides.",
  });
}

export async function deleteStudentSubjectOverrideAction(overrideId: string) {
  return runMutation<
    typeof CreateStudentSubjectOverrideSchema,
    never
  >({
    values: {},
    schema: CreateStudentSubjectOverrideSchema,
    authorize: getAuthorizedAdmin,
    execute: async (_, ctx) => {
      const { error } = await ctx.supabase
        .from("student_subject_overrides")
        .delete()
        .eq("id", overrideId);
      return { error };
    },
    revalidate: ["/schedule"],
    successMessage: "Subject override deleted.",
    unauthorizedMessage: "Only admins can manage subject overrides.",
  });
}
