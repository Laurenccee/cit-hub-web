import * as z from "zod/mini";
import { DAYS_OF_WEEK } from "../types";

export const DAY_VALUES = DAYS_OF_WEEK.map((d) => d.value) as [
  string,
  ...string[],
];

export const CreateSubjectSchema = z.object({
  code: z.string().check(z.minLength(2, "Subject code is required")),
  name: z.string().check(z.minLength(2, "Subject name is required")),
  units: z.number(),
});

export const UpdateSubjectSchema = z.extend(CreateSubjectSchema, {
  id: z.string(),
});

export const CreateClassScheduleSchema = z.object({
  courseId: z.union([z.optional(z.string()), z.literal("")]),
  yearLevel: z.string().check(z.minLength(1, "Year level is required")),
  section: z.string().check(z.minLength(1, "Section is required")),
  majorId: z.union([z.optional(z.string()), z.literal("")]),
  subjectId: z.string(),
  instructorId: z.union([z.optional(z.string()), z.literal("")]),
  dayOfWeek: z.enum(DAY_VALUES, {
    message: "Please select a day",
  }),
  startTime: z.string().check(z.minLength(1, "Start time is required")),
  endTime: z.string().check(z.minLength(1, "End time is required")),
  room: z.optional(z.string()),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

export const UpdateClassScheduleSchema = z.extend(CreateClassScheduleSchema, {
  id: z.string(),
});

export const CreateStudentSubjectOverrideSchema = z.object({
  studentId: z.string(),
  subjectId: z.string(),
  classScheduleId: z.union([z.optional(z.string()), z.literal("")]),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

export const UpdateStudentSubjectOverrideSchema =
  z.extend(CreateStudentSubjectOverrideSchema, {
    id: z.string(),
    isActive: z.boolean(),
  });

export type CreateSubjectData = z.infer<typeof CreateSubjectSchema>;
export type UpdateSubjectData = z.infer<typeof UpdateSubjectSchema>;
export type CreateClassScheduleData = z.infer<typeof CreateClassScheduleSchema>;
export type UpdateClassScheduleData = z.infer<typeof UpdateClassScheduleSchema>;
export type CreateStudentSubjectOverrideData = z.infer<
  typeof CreateStudentSubjectOverrideSchema
>;
export type UpdateStudentSubjectOverrideData = z.infer<
  typeof UpdateStudentSubjectOverrideSchema
>;
