"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/mini";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type {
  ClassSchedule,
  CourseOption,
  FacultyOption,
  MajorOption,
  Subject,
} from "../types";

const ClassScheduleFormSchema = z.object({
  id: z.optional(z.string()),
  courseId: z.union([z.optional(z.string()), z.literal("")]),
  yearLevel: z.string().check(z.minLength(1, "Year level is required")),
  section: z.string().check(z.minLength(1, "Section is required")),
  majorId: z.union([z.optional(z.string()), z.literal("")]),
  subjectId: z.string(),
  instructorId: z.union([z.optional(z.string()), z.literal("")]),
  dayOfWeek: z.enum(["MON", "TUE", "WED", "THU", "FRI"], {
    message: "Please select a day",
  }),
  startTime: z.string().check(z.minLength(1, "Start time is required")),
  endTime: z.string().check(z.minLength(1, "End time is required")),
  room: z.optional(z.string()),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year"] as const;
const SECTIONS = ["A", "B", "C", "D"] as const;
const DAYS = [
  { value: "MON", label: "Monday" },
  { value: "TUE", label: "Tuesday" },
  { value: "WED", label: "Wednesday" },
  { value: "THU", label: "Thursday" },
  { value: "FRI", label: "Friday" },
] as const;

const TIME_SLOTS = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
] as const;

interface ClassScheduleDialogProps {
  schedule?: ClassSchedule | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  courses: CourseOption[];
  majors: MajorOption[];
  faculty: FacultyOption[];
  subjects: Subject[];
}

export default function ClassScheduleDialog({
  schedule,
  open,
  onOpenChange,
  onSuccess,
  courses,
  majors,
  faculty,
  subjects,
}: ClassScheduleDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const isEdit = !!schedule;

  const form = useForm<z.infer<typeof ClassScheduleFormSchema>>({
    resolver: zodResolver(ClassScheduleFormSchema),
    defaultValues: {
      courseId: schedule?.course_id ?? "",
      yearLevel: schedule?.year_level ?? "",
      section: schedule?.section ?? "",
      majorId: schedule?.major_id ?? "",
      subjectId: schedule?.subject_id ?? "",
      instructorId: schedule?.instructor_id ?? "",
      dayOfWeek: (schedule?.day_of_week as
        | "MON"
        | "TUE"
        | "WED"
        | "THU"
        | "FRI") ?? "MON",
      startTime: schedule?.start_time ?? "",
      endTime: schedule?.end_time ?? "",
      room: schedule?.room ?? "",
      academicYear: schedule?.academic_year ?? "",
      ...(isEdit ? { id: schedule.id } : {}),
    },
  });

  useEffect(() => {
    if (schedule) {
      form.setValue("courseId", schedule.course_id ?? "");
      form.setValue("yearLevel", schedule.year_level);
      form.setValue("section", schedule.section);
      form.setValue("majorId", schedule.major_id ?? "");
      form.setValue("subjectId", schedule.subject_id);
      form.setValue("instructorId", schedule.instructor_id ?? "");
      form.setValue(
        "dayOfWeek",
        schedule.day_of_week as "MON" | "TUE" | "WED" | "THU" | "FRI",
      );
      form.setValue("startTime", schedule.start_time);
      form.setValue("endTime", schedule.end_time);
      form.setValue("room", schedule.room ?? "");
      form.setValue("academicYear", schedule.academic_year);
      form.setValue("id", schedule.id);
    }
  }, [schedule, form]);

  const onSubmit = async (data: z.infer<typeof ClassScheduleFormSchema>) => {
    setIsPending(true);
    try {
      if (isEdit) {
        const { updateClassScheduleAction } = await import("../action/index");
        const result = await updateClassScheduleAction({
          ...data,
          id: data.id ?? "",
        });
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      } else {
        const { createClassScheduleAction } = await import("../action/index");
        const result = await createClassScheduleAction(data);
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      }
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {isEdit ? "Edit Class Schedule" : "Assign Subject to Class"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Class Schedule" : "Assign Subject to Class"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update the schedule for ${
                  subjects.find((s) => s.id === form.getValues("subjectId"))?.code
                ?? ""
                }.`
              : "Assign a subject to a class section (course + year + major + section)."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subjectId">Subject</Label>
            <Select
              id="subjectId"
              {...form.register("subjectId")}
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s.units} units)
                </option>
              ))}
            </Select>
            {form.formState.errors.subjectId && (
              <p className="text-xs font-semibold text-destructive">
                {form.formState.errors.subjectId.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="courseId">Course</Label>
              <Select
                id="courseId"
                {...form.register("courseId")}
              >
                <option value="">None</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="yearLevel">Year Level</Label>
              <Select
                id="yearLevel"
                {...form.register("yearLevel")}
              >
                {YEAR_LEVELS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
              {form.formState.errors.yearLevel && (
                <p className="text-xs font-semibold text-destructive">
                  {form.formState.errors.yearLevel.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="section">Section</Label>
              <Select
                id="section"
                {...form.register("section")}
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    Section {s}
                  </option>
                ))}
              </Select>
              {form.formState.errors.section && (
                <p className="text-xs font-semibold text-destructive">
                  {form.formState.errors.section.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="majorId">Major</Label>
              <Select
                id="majorId"
                {...form.register("majorId")}
              >
                <option value="">None</option>
                {majors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="instructorId">Instructor (Faculty)</Label>
              <Select
                id="instructorId"
                {...form.register("instructorId")}
              >
                <option value="">None</option>
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.first_name} {f.last_name} ({f.employee_id ?? "—"})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dayOfWeek">Day</Label>
              <Select
                id="dayOfWeek"
                {...form.register("dayOfWeek")}
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time</Label>
              <Select
                id="startTime"
                {...form.register("startTime")}
              >
                {TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              {form.formState.errors.startTime && (
                <p className="text-xs font-semibold text-destructive">
                  {form.formState.errors.startTime.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime">End Time</Label>
              <Select
                id="endTime"
                {...form.register("endTime")}
              >
                {TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              {form.formState.errors.endTime && (
                <p className="text-xs font-semibold text-destructive">
                  {form.formState.errors.endTime.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="room">Room</Label>
            <Input
              id="room"
              {...form.register("room")}
              placeholder="e.g. Vulcan Foundry Rm 102"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="academicYear">Academic Year</Label>
            <Input
              id="academicYear"
              {...form.register("academicYear")}
              placeholder="e.g. 2026-27"
            />
            {form.formState.errors.academicYear && (
              <p className="text-xs font-semibold text-destructive">
                {form.formState.errors.academicYear.message}
              </p>
            )}
          </div>

          {isEdit && (
            <div className="space-y-2">
              <Label htmlFor="id">Schedule ID</Label>
              <Input id="id" defaultValue={schedule?.id ?? ""} readOnly />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-primary hover:bg-primary/90"
            >
              {isPending ? "Saving…" : isEdit ? "Save Changes" : "Assign Subject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
