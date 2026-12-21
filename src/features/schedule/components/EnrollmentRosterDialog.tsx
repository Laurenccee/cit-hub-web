"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardList } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { useConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StudentSubjectEnrollment } from "../types";
import { deleteStudentEnrollmentAction } from "../action";
import {
  fieldLabel,
  ScheduleDialogBody,
  ScheduleDialogContent,
  ScheduleDialogFooter,
  ScheduleDialogHeader,
} from "./DialogFrame";

const TYPE_LABEL: Record<string, string> = {
  sit_in: "Sit-in",
  added: "Added",
  dropped: "Dropped",
};

function describe(enrollment: StudentSubjectEnrollment) {
  return {
    studentName: enrollment.students
      ? `${enrollment.students.first_name} ${enrollment.students.last_name}`
      : "Unrecorded student",
    studentNumber: enrollment.students?.student_id
      ? `#${enrollment.students.student_id}`
      : "No ID",
    subjectCode: enrollment.subjects?.code ?? "SUBJ",
    subjectName: enrollment.subjects?.name ?? "Subject",
    typeLabel: TYPE_LABEL[enrollment.enrollment_type] ?? enrollment.enrollment_type,
    sectionLabel: enrollment.class_sections
      ? `${enrollment.class_sections.courses?.code ?? "CLASS"} ${
          enrollment.class_sections.year_level
        } ${enrollment.class_sections.section}`
      : "Home class",
    isDropped: enrollment.enrollment_type === "dropped",
  };
}

interface EnrollmentRosterDialogProps {
  enrollments: StudentSubjectEnrollment[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  academicYear: string;
  onOpenAdd: () => void;
  onEdit: (enrollment: StudentSubjectEnrollment) => void;
}

export default function EnrollmentRosterDialog({
  enrollments,
  open,
  onOpenChange,
  onSuccess,
  academicYear,
  onOpenAdd,
  onEdit,
}: EnrollmentRosterDialogProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();

  const handleDelete = async (
    enrollmentId: string,
    studentName: string,
    subjectCode: string,
  ) => {
    if (
      !(await confirm({
        title: "Remove enrollment",
        description: `Remove the ${subjectCode} exception for ${studentName}?`,
        confirmLabel: "Remove",
      }))
    ) {
      return;
    }

    setDeletingId(enrollmentId);
    try {
      const result = await deleteStudentEnrollmentAction(enrollmentId);
      if (!result.success) {
        toast.error("Could not remove the enrollment", {
          description: result.message,
        });
        return;
      }
      toast.success("Enrollment removed");
      onSuccess();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent className="sm:max-w-210">
        <ScheduleDialogHeader
          icon={ClipboardList}
          eyebrow="Registrar Exceptions"
          title="Student Subject Register"
          description="Irregular sit-ins, added subjects, and dropped subjects for the term. Regular class load is derived from the timetable and is not listed here."
          meta={`AY ${academicYear}`}
        />

        <ScheduleDialogBody className="space-y-4">
          {enrollments.length === 0 ? (
            <div className="border-2 border-dashed border-foreground/40 bg-secondary/20 p-8 text-center">
              <span className="mb-1 block font-grotesque text-base font-bold text-foreground uppercase">
                No enrollments on file
              </span>
              <p className="font-press-serif text-xs italic text-muted-foreground">
                Every student is currently following their regular class load.
              </p>
            </div>
          ) : (
            <>
              {/* Phones: one docket card per exception, never a sideways table. */}
              <div className="space-y-2 sm:hidden">
                {enrollments.map((enrollment) => {
                  const row = describe(enrollment);

                  return (
                    <article
                      key={enrollment.id}
                      className="border-2 border-foreground bg-card p-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <strong className="block font-teletype text-xs text-foreground">
                            {row.studentName}
                          </strong>
                          <span className="font-teletype text-2xs text-primary">
                            {row.studentNumber}
                          </span>
                        </div>
                        <Badge
                          variant={row.isDropped ? "secondary" : "default"}
                          size="sm"
                          className="shrink-0"
                        >
                          {row.isDropped ? "DROPPED" : "ACTIVE"}
                        </Badge>
                      </div>

                      <dl className="mt-2 space-y-1 border-t border-foreground/20 pt-2">
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <dt className={cn(fieldLabel, "shrink-0")}>Subject</dt>
                          <dd className="min-w-0 truncate font-teletype text-xs">
                            {row.subjectCode} — {row.subjectName}
                          </dd>
                        </div>
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <dt className={cn(fieldLabel, "shrink-0")}>Type</dt>
                          <dd className="min-w-0 truncate font-teletype text-xs">
                            {row.typeLabel}
                          </dd>
                        </div>
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <dt className={cn(fieldLabel, "shrink-0")}>Class</dt>
                          <dd className="min-w-0 truncate font-teletype text-xs">
                            {row.sectionLabel}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-2 flex justify-end gap-1 border-t border-foreground/20 pt-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            onOpenChange(false);
                            onEdit(enrollment);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={deletingId === enrollment.id}
                          onClick={() =>
                            handleDelete(
                              enrollment.id,
                              row.studentName,
                              row.subjectCode,
                            )
                          }
                          className="text-destructive hover:bg-destructive/10"
                        >
                          {deletingId === enrollment.id ? "…" : "Remove"}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Tablets and up: the full register. */}
              <div className="hidden overflow-hidden border-2 border-foreground sm:block">
                <table className="w-full table-fixed border-collapse text-left">
                  <thead>
                    <tr className="border-b-2 border-foreground bg-secondary font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
                      <th className="w-[26%] border-r border-foreground/40 p-2">
                        Student
                      </th>
                      <th className="w-[26%] border-r border-foreground/40 p-2">
                        Subject
                      </th>
                      <th className="w-[12%] border-r border-foreground/40 p-2">
                        Type
                      </th>
                      <th className="hidden w-[16%] border-r border-foreground/40 p-2 lg:table-cell">
                        Class
                      </th>
                      <th className="w-[10%] border-r border-foreground/40 p-2 text-center">
                        Status
                      </th>
                      <th className="w-[16%] p-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/30">
                    {enrollments.map((enrollment) => {
                      const row = describe(enrollment);

                      return (
                        <tr
                          key={enrollment.id}
                          className="hover:bg-secondary/40"
                        >
                          <td className="border-r border-foreground/30 p-2 align-top">
                            <strong className="block font-teletype text-xs text-foreground">
                              {row.studentName}
                            </strong>
                            <span className="font-teletype text-2xs text-primary">
                              {row.studentNumber}
                            </span>
                          </td>
                          <td className="border-r border-foreground/30 p-2 align-top">
                            <span className="block truncate font-teletype text-xs font-bold text-foreground">
                              {row.subjectCode}
                            </span>
                            <span className="block truncate font-press-serif text-2xs italic text-muted-foreground">
                              {row.subjectName}
                            </span>
                          </td>
                          <td className="border-r border-foreground/30 p-2 align-top font-teletype text-2xs font-bold uppercase">
                            {row.typeLabel}
                          </td>
                          <td className="hidden border-r border-foreground/30 p-2 align-top font-teletype text-2xs lg:table-cell">
                            {row.sectionLabel}
                          </td>
                          <td className="border-r border-foreground/30 p-2 text-center align-middle">
                            <Badge
                              variant={row.isDropped ? "secondary" : "default"}
                              size="sm"
                            >
                              {row.isDropped ? "DROPPED" : "ACTIVE"}
                            </Badge>
                          </td>
                          <td className="p-1 text-center align-middle">
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => {
                                onOpenChange(false);
                                onEdit(enrollment);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              disabled={deletingId === enrollment.id}
                              onClick={() =>
                                handleDelete(
                                  enrollment.id,
                                  row.studentName,
                                  row.subjectCode,
                                )
                              }
                              className="text-destructive hover:bg-destructive/10"
                            >
                              {deletingId === enrollment.id ? "…" : "Remove"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ScheduleDialogBody>

        <ScheduleDialogFooter>
          <Button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenAdd();
            }}
          >
            + Enroll Student
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </ScheduleDialogFooter>
      </ScheduleDialogContent>
    </Dialog>
    {confirmDialog}
    </>
  );
}
