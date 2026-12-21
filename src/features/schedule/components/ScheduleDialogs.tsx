"use client";

import type {
  ClassSchedule,
  ClassSectionOption,
  CourseOption,
  FacultyOption,
  MajorOption,
  StudentOption,
  StudentSubjectEnrollment,
  Subject,
} from "../types";
import type {
  ScheduleDialogEntry,
  ScheduleDialogState,
} from "../utils/schedule-dialog-state";
import ClassSectionDialog from "./ClassSectionDialog";
import EnrollmentRosterDialog from "./EnrollmentRosterDialog";
import SlotDetailDialog from "./SlotDetailDialog";
import StudentEnrollmentDialog from "./StudentEnrollmentDialog";
import SubjectAssignmentDialog from "./SubjectAssignmentDialog";
import SubjectDialog from "./SubjectDialog";

interface ScheduleDialogsProps {
  activeDialog: ScheduleDialogState;
  onOpen: (dialog: ScheduleDialogEntry) => void;
  onClose: (kind: ScheduleDialogEntry["kind"]) => void;
  onSuccess: () => void;
  onDeleteAssignment: (schedule: ClassSchedule) => void;
  isAdmin: boolean;
  academicYear: string;
  courses: CourseOption[];
  majors: MajorOption[];
  faculty: FacultyOption[];
  students: StudentOption[];
  classSections: ClassSectionOption[];
  subjects: Subject[];
  enrollments: StudentSubjectEnrollment[];
}

export default function ScheduleDialogs({
  activeDialog,
  onOpen,
  onClose,
  onSuccess,
  onDeleteAssignment,
  isAdmin,
  academicYear,
  courses,
  majors,
  faculty,
  students,
  classSections,
  subjects,
  enrollments,
}: ScheduleDialogsProps) {
  const subject =
    activeDialog?.kind === "subject" ? activeDialog.subject : null;
  const section =
    activeDialog?.kind === "section" ? activeDialog.section : null;
  const assignment =
    activeDialog?.kind === "assignment" ? activeDialog.assignment : null;
  const assignmentPrefill =
    activeDialog?.kind === "assignment" ? activeDialog.prefill : undefined;
  const enrollment =
    activeDialog?.kind === "enrollment" ? activeDialog.enrollment : null;
  const slotDetail =
    activeDialog?.kind === "slotDetail" ? activeDialog : null;

  return (
    <>
      <SubjectDialog
        key={`subject-${activeDialog?.kind === "subject" ? "open" : "closed"}-${subject?.id ?? "new"}`}
        subject={subject}
        open={activeDialog?.kind === "subject"}
        onOpenChange={(open) => {
          if (!open) onClose("subject");
        }}
        onSuccess={onSuccess}
      />

      <ClassSectionDialog
        key={`section-${activeDialog?.kind === "section" ? "open" : "closed"}-${section?.id ?? "new"}`}
        section={section}
        open={activeDialog?.kind === "section"}
        onOpenChange={(open) => {
          if (!open) onClose("section");
        }}
        onSuccess={onSuccess}
        courses={courses}
        majors={majors}
        faculty={faculty}
        defaultAcademicYear={academicYear}
      />

      <SubjectAssignmentDialog
        key={`assignment-${activeDialog?.kind === "assignment" ? "open" : "closed"}-${assignment?.id ?? assignmentPrefill?.dayOfWeek ?? "new"}-${assignmentPrefill?.startTime ?? ""}-${assignmentPrefill?.classSectionId ?? ""}`}
        assignment={assignment}
        prefill={assignmentPrefill}
        open={activeDialog?.kind === "assignment"}
        onOpenChange={(open) => {
          if (!open) onClose("assignment");
        }}
        onSuccess={onSuccess}
        classSections={classSections}
        subjects={subjects}
        faculty={faculty}
        defaultAcademicYear={academicYear}
        onOpenClassSectionDialog={() =>
          onOpen({ kind: "section", section: null })
        }
        onOpenSubjectDialog={() =>
          onOpen({ kind: "subject", subject: null })
        }
      />

      <StudentEnrollmentDialog
        key={`enrollment-${activeDialog?.kind === "enrollment" ? "open" : "closed"}-${enrollment?.id ?? "new"}`}
        enrollment={enrollment}
        open={activeDialog?.kind === "enrollment"}
        onOpenChange={(open) => {
          if (!open) onClose("enrollment");
        }}
        onSuccess={onSuccess}
        students={students}
        subjects={subjects}
        classSections={classSections}
        defaultAcademicYear={academicYear}
      />

      <EnrollmentRosterDialog
        enrollments={enrollments}
        open={activeDialog?.kind === "roster"}
        onOpenChange={(open) => {
          if (!open) onClose("roster");
        }}
        onSuccess={onSuccess}
        academicYear={academicYear}
        onOpenAdd={() =>
          onOpen({ kind: "enrollment", enrollment: null })
        }
        onEdit={(updatedEnrollment) =>
          onOpen({ kind: "enrollment", enrollment: updatedEnrollment })
        }
      />

      <SlotDetailDialog
        schedule={slotDetail?.schedule ?? null}
        conflicts={slotDetail?.conflicts ?? []}
        open={activeDialog?.kind === "slotDetail"}
        onOpenChange={(open) => {
          if (!open) onClose("slotDetail");
        }}
        isAdmin={isAdmin}
        onEdit={(target) => onOpen({ kind: "assignment", assignment: target })}
        onDelete={onDeleteAssignment}
      />
    </>
  );
}
