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
  Subject,
  StudentOption,
  ClassScheduleOption,
} from "../types";

const StudentOverrideFormSchema = z.object({
  id: z.optional(z.string()),
  studentId: z.string(),
  subjectId: z.string(),
  classScheduleId: z.union([z.optional(z.string()), z.literal("")]),
  academicYear: z.string().check(z.minLength(4, "Academic year is required")),
});

interface StudentOverrideDialogProps {
  override?: {
    id: string;
    student_id: string;
    subject_id: string;
    class_schedule_id?: string | null;
    academic_year: string;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  students: StudentOption[];
  subjects: Subject[];
  classSchedules: ClassScheduleOption[];
}

export default function StudentOverrideDialog({
  override,
  open,
  onOpenChange,
  onSuccess,
  students,
  subjects,
  classSchedules,
}: StudentOverrideDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const isEdit = !!override;

  const form = useForm<z.infer<typeof StudentOverrideFormSchema>>({
    resolver: zodResolver(StudentOverrideFormSchema),
    defaultValues: {
      studentId: override?.student_id ?? "",
      subjectId: override?.subject_id ?? "",
      classScheduleId: override?.class_schedule_id ?? "",
      academicYear: override?.academic_year ?? "",
      ...(isEdit ? { id: override.id } : {}),
    },
  });

  useEffect(() => {
    if (override) {
      form.setValue("studentId", override.student_id);
      form.setValue("subjectId", override.subject_id);
      form.setValue("classScheduleId", override.class_schedule_id ?? "");
      form.setValue("academicYear", override.academic_year);
      form.setValue("id", override.id);
    }
  }, [override, form]);

  const onSubmit = async (data: z.infer<typeof StudentOverrideFormSchema>) => {
    setIsPending(true);
    try {
      if (isEdit) {
        const { updateStudentSubjectOverrideAction } = await import("../action/index");
        const result = await updateStudentSubjectOverrideAction({
          id: data.id ?? "",
          studentId: data.studentId,
          subjectId: data.subjectId,
          classScheduleId: data.classScheduleId,
          academicYear: data.academicYear,
          isActive: true,
        });
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      } else {
        const { createStudentSubjectOverrideAction } = await import("../action/index");
        const result = await createStudentSubjectOverrideAction(data);
        if (result.success) {
          onSuccess();
          onOpenChange(false);
        }
      }
    } finally {
      setIsPending(false);
    }
  };

  const studentLabel = students.find((s) => s.id === form.getValues("studentId"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {isEdit ? "Edit Override" : "Add Student Override"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Student Override" : "Add Student Override"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update the subject override for ${studentLabel?.first_name ?? ""} ${studentLabel?.last_name ?? ""}.`
              : "Assign a subject to an individual student (irregular student sit-in) outside their class section."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="studentId">Student</Label>
            <Select
              id="studentId"
              {...form.register("studentId")}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name} — {s.student_id ?? "—"}
                </option>
              ))}
            </Select>
            {form.formState.errors.studentId && (
              <p className="text-xs font-semibold text-destructive">
                {form.formState.errors.studentId.message}
              </p>
            )}
          </div>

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

          <div className="space-y-2">
            <Label htmlFor="classScheduleId">Replaces Class Schedule (optional)</Label>
            <Select
              id="classScheduleId"
              {...form.register("classScheduleId")}
            >
              <option value="">None</option>
              {classSchedules.map((cs) => {
                const subj = subjects.find((s) => s.id === cs.subject_id);
                return (
                  <option key={cs.id} value={cs.id}>
                    {subj?.code ?? cs.subject_id} — {cs.day_of_week} {cs.start_time}–{cs.end_time}
                  </option>
                );
              })}
            </Select>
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
              <Label htmlFor="id">Override ID</Label>
              <Input id="id" defaultValue={override?.id ?? ""} readOnly />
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
              {isPending ? "Saving…" : isEdit ? "Save Changes" : "Add Override"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
