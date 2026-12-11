import * as z from "zod/mini";
import { DAYS_OF_WEEK, SUBJECT_TYPES } from "../types";

export const DAY_VALUES = DAYS_OF_WEEK.map((d) => d.value) as [
  string,
  ...string[],
];

export const SUBJECT_TYPE_VALUES = SUBJECT_TYPES.map((t) => t.value) as [
  string,
  ...string[],
];

/** Deletion carries no payload; the target id is a function argument. */
export const DeleteByIdSchema = z.object({});

export const YEAR_LEVEL_VALUES = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
] as [string, ...string[]];

export const ENROLLMENT_TYPES = ["sit_in", "added", "dropped"] as [
  string,
  ...string[],
];

/** Optional foreign key: an empty select value maps to "unassigned". */
const optionalId = z.union([z.optional(z.string()), z.literal("")]);

export const CreateSubjectSchema = z.object({
  code: z.string().check(z.minLength(2, "Subject code is required")),
  name: z.string().check(z.minLength(2, "Subject name is required")),
  units: z.number().check(z.positive("Units must be greater than zero")),
});

export const UpdateSubjectSchema = z.extend(CreateSubjectSchema, {
  id: z.string(),
});

/** One weekly meeting slot for a subject assignment. */
export const ScheduleMeetingSlotSchema = z.object({
  dayOfWeek: z.enum(DAY_VALUES, {
    message: "Please select a day",
  }),
  startTime: z.string().check(z.minLength(1, "Start time is required")),
  endTime: z.string().check(z.minLength(1, "End time is required")),
  subjectType: z.enum(SUBJECT_TYPE_VALUES, {
    message: "Please select lecture or laboratory",
  }),
  room: z.optional(z.string()),
});

/** ── Class sections ─────────────────────────────────────────────────── */

export const CreateClassSectionSchema = z.object({
  courseId: optionalId,
  majorId: optionalId,
  yearLevel: z.enum(YEAR_LEVEL_VALUES, {
    message: "Please select a year level",
  }),
  section: z.string().check(z.minLength(1, "Section is required")),
  adviserId: optionalId,
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

export const UpdateClassSectionSchema = z.extend(CreateClassSectionSchema, {
  id: z.string(),
});

/** ── Class subject assignments ─────────────────────────────────────── */

export const CreateSubjectAssignmentSchema = z.object({
  classSectionId: z.string().check(z.minLength(1, "Class section is required")),
  subjectId: z.string().check(z.minLength(1, "Subject is required")),
  teacherId: optionalId,
  room: z.optional(z.string()),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
  slots: z
    .array(ScheduleMeetingSlotSchema)
    .check(z.minLength(1, "At least one meeting day is required")),
});

export const UpdateSubjectAssignmentSchema = z.object({
  id: z.string(),
  classSectionId: z.string().check(z.minLength(1, "Class section is required")),
  subjectId: z.string().check(z.minLength(1, "Subject is required")),
  teacherId: optionalId,
  dayOfWeek: z.enum(DAY_VALUES, {
    message: "Please select a day",
  }),
  startTime: z.string().check(z.minLength(1, "Start time is required")),
  endTime: z.string().check(z.minLength(1, "End time is required")),
  subjectType: z.enum(SUBJECT_TYPE_VALUES, {
    message: "Please select lecture or laboratory",
  }),
  room: z.optional(z.string()),
});

/** ── Student subject enrollments ───────────────────────────────────── */

export const CreateStudentEnrollmentSchema = z.object({
  studentId: z.string().check(z.minLength(1, "Student is required")),
  subjectId: z.string().check(z.minLength(1, "Subject is required")),
  classSectionId: optionalId,
  enrollmentType: z.enum(ENROLLMENT_TYPES, {
    message: "Please select an enrollment type",
  }),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

export const UpdateStudentEnrollmentSchema = z.extend(
  CreateStudentEnrollmentSchema,
  {
    id: z.string(),
    isActive: z.boolean(),
  },
);

export type CreateSubjectData = z.infer<typeof CreateSubjectSchema>;
export type UpdateSubjectData = z.infer<typeof UpdateSubjectSchema>;
export type ScheduleMeetingSlotData = z.infer<typeof ScheduleMeetingSlotSchema>;
export type CreateClassSectionData = z.infer<typeof CreateClassSectionSchema>;
export type UpdateClassSectionData = z.infer<typeof UpdateClassSectionSchema>;
export type CreateSubjectAssignmentData = z.infer<
  typeof CreateSubjectAssignmentSchema
>;
export type UpdateSubjectAssignmentData = z.infer<
  typeof UpdateSubjectAssignmentSchema
>;
export type CreateStudentEnrollmentData = z.infer<
  typeof CreateStudentEnrollmentSchema
>;
export type UpdateStudentEnrollmentData = z.infer<
  typeof UpdateStudentEnrollmentSchema
>;
